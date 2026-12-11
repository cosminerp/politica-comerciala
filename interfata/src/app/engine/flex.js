// Ambalaje flexibile: totul se calculează pe kilogram de produs finit (net).
// Gramajul rezultă din geometria familiei și densitatea amestecului; costul din traseul de producție.
// Aceleași formule există pe server în lib/flex.php; cele două trebuie să rămână identice.

import { lenientMissing } from './lenient';
import { recipeSections } from './recipes';
import { groupAverage } from './machine-groups';
export var FLEX_FAMILY = 'film';
export var DEFAULT_FLEX_FORMULA = '(material + productie + ambalare) * (1 + indirecte + profit)';
export var FLEX_GEOMETRIES = [
  { value: 'bag', label: 'Sac / pungă (cu sau fără pliuri)' },
  { value: 'tshirt', label: 'Sacoșă maiou' },
  { value: 'film', label: 'Folie (plană, semitub, tub)' },
];
export var FLEX_STEP_KINDS = [
  { value: 'extrusion', label: 'Extrudare' },
  { value: 'printing', label: 'Imprimare' },
  { value: 'converting', label: 'Confecționare (sudare / decupare)' },
  { value: 'other', label: 'Altă operațiune' },
];
export var FLEX_STEP_WHEN = [
  { value: 'always', label: 'Întotdeauna' },
  { value: 'printed', label: 'Doar la imprimate' },
  { value: 'unprinted', label: 'Doar la neimprimate' },
];
export var FLEX_RATE_UNITS = [
  { value: 'kg/h', label: 'kg / oră' },
  { value: 'buc/min', label: 'buc / minut' },
  { value: 'm/min', label: 'm / minut' },
];
export var FLEX_STRUCTURES = [
  { value: 'flat', label: 'Plană (1 strat)' },
  { value: 'semitube', label: 'Semitub (2 straturi)' },
  { value: 'tube', label: 'Tub (2 straturi)' },
];
export var FLEX_SEGMENTS_TIERED = ['small', 'medium', 'large'];

var step = (id, name, kind, when) => ({
  id,
  name,
  kind,
  when,
  machineId: null,
  rate: null,
  rateUnit: kind === 'converting' ? 'buc/min' : kind === 'printing' ? 'm/min' : 'kg/h',
  operators: null,
  energyKw: null,
  hourlyCost: null,
  scrapPct: 0,
  extraLeiKg: 0,
  extraPerColor: 0,
  setupLei: 0,
  setupPerColor: 0,
});
var extrude = () => step('extrudare', 'Extrudare', 'extrusion', 'always'),
  print = () => step('imprimare', 'Imprimare', 'printing', 'printed'),
  seal = (name = 'Sudare') => step('sudare', name, 'converting', 'always');

export function createFlexDefaults(geometry) {
  return {
    materials: [{ materialId: geometry === 'tshirt' ? 'hdpe' : 'ldpe', pct: 1 }],
    thicknessUm: null,
    widthMm: null,
    lengthMm: null,
    sideGussetMm: 0,
    bottomGussetMm: 0,
    flapMm: 0,
    cutWidthMm: 0,
    cutDepthMm: 0,
    cutShapePct: 1,
    extraGrams: 0,
    structure: 'flat',
    rollLengthM: null,
    rollKg: null,
    piecesPerSet: null,
    piecesPerRoll: null,
  };
}

function family(id, name, geometry, route, minimums, units) {
  return {
    id,
    name,
    geometry,
    active: true,
    printable: true,
    units,
    defaults: createFlexDefaults(geometry),
    route,
    minimums,
    packagingLeiKg: null,
    kgPerPallet: null,
    rates: {},
  };
}
var kg = (qty) => ({ qty, unit: 'kg' });

/** Rețete de bază: câte una pentru fiecare materie primă (fără coloranți), ex. „doar HDPE”, „doar rLDPE Negru”. */
export function createBasicRecipes(materials, existing = []) {
  return materials
    .filter((m) => !/masterbatch|colorant/i.test(m.name + ' ' + m.id))
    .filter((m) => !existing.some((r) => r.materials.length === 1 && r.materials[0].materialId === m.id))
    .map((m) => ({
      id: 'r-' + m.id,
      name: m.name,
      materials: [{ materialId: m.id, pct: 1 }],
      families: [],
      active: true,
    }))
    .filter((r) => !existing.some((x) => x.id === r.id));
}

export function createFlexSettings() {
  let bags = (id, name, units = ['kg', 'buc']) =>
    family(id, name, 'bag', [extrude(), print(), seal()], { unprinted: kg(600), printed: kg(800) }, units);
  let fs = {
    version: 1,
    materials: [
      { id: 'ldpe', name: 'LDPE', density: 0.92, eurKg: null },
      { id: 'lldpe', name: 'LLDPE', density: 0.92, eurKg: null },
      { id: 'hdpe', name: 'HDPE', density: 0.95, eurKg: null },
      { id: 'ldpe-rec', name: 'rLDPE Transparent', density: 0.93, eurKg: null },
      { id: 'rldpe-color', name: 'rLDPE Color', density: 0.93, eurKg: null },
      { id: 'rldpe-black', name: 'rLDPE Negru', density: 0.94, eurKg: null },
      { id: 'pp', name: 'PP', density: 0.9, eurKg: null },
      { id: 'bio', name: 'Biodegradabil compostabil (EN 13432)', density: 1.25, eurKg: null },
      { id: 'masterbatch', name: 'Masterbatch (colorant)', density: 1.5, eurKg: null },
    ],
    recipes: [],
    palletsTruck: null,
    palletsTir: null,
    families: [
      family('films', 'Folii', 'film', [extrude(), print()], { unprinted: kg(400), printed: kg(800) }, [
        'kg',
        'rolă',
      ]),
      bags('sacks', 'Saci'),
      bags('bags', 'Pungi'),
      family(
        'garbage',
        'Saci menajeri',
        'bag',
        [extrude(), print(), seal('Rolare și sudare')],
        { unprinted: kg(600), printed: kg(800) },
        ['kg', 'rolă', 'buc'],
      ),
      bags('courier', 'Plicuri pentru curier'),
      family(
        'vest',
        'Sacoșe maiou',
        'tshirt',
        [extrude(), print(), seal('Sudare și decupare')],
        { unprinted: kg(600), printed: { qty: 30000, unit: 'buc' } },
        ['kg', 'buc'],
      ),
      family(
        'banana',
        'Sacoșe banană',
        'bag',
        [extrude(), print(), seal('Sudare și decupare')],
        { unprinted: kg(600), printed: { qty: 30000, unit: 'buc' } },
        ['kg', 'buc'],
      ),
      bags('food-sets', 'Pungi alimentare la set', ['kg', 'set', 'buc']),
      bags('bags-kg', 'Pungi la kilogram'),
    ],
  };
  // 2.15.0: rețetele le face utilizatorul (procentual, din materiile prime folosite); platforma nu mai creează rețete.
  fs.recipes = [];
  return fs;
}

var need = (v, label, positive = false) => {
    if (v == null || !Number.isFinite(v) || v < 0 || (positive && v <= 0)) {
      let z = lenientMissing(v, label, positive);
      if (z != null) return z;
      throw Error(`Completează ${label}.`);
    }
    return v;
  },
  share = (v, label) => {
    if (v == null || !Number.isFinite(v) || v < 0 || v > 1) throw Error(`Completează ${label} (0–100%).`);
    return v;
  },
  whole = (v, label) => {
    if (v == null || !Number.isInteger(v) || v < 1) throw Error(`Completează ${label} (număr întreg).`);
    return v;
  };

/** Setările flexibilelor, dacă produsul este configurat pe familie și calculatorul este pornit în ediție. */
export function flexSettingsFor(state, p) {
  let fs = state.flexSettings;
  return fs && fs.version === 1 && p.family === FLEX_FAMILY && p.flex ? fs : null;
}

export function flexFamily(fs, id) {
  return (fs?.families || []).find((f) => f.id === id) || null;
}

export function requireFlexFamily(fs, p) {
  let fam = flexFamily(fs, p.flex.familyId);
  if (!fam) throw Error('Alege familia produsului flexibil.');
  return fam;
}

/** Amestecul: densitate 1/ρ = Σ w/ρ, preț Σ w × €/kg (procente de masă, total 100%). */
export function flexBlend(fs, materials) {
  if (!Array.isArray(materials) || !materials.length) throw Error('Alege materia primă.');
  let total = 0,
    inverse = 0;
  for (let m of materials) {
    let def = (fs.materials || []).find((x) => x.id === m.materialId);
    if (!def) throw Error('Materie primă inexistentă în Ambalaje flexibile.');
    let w = share(m.pct, 'procentul din ' + def.name);
    total += w;
    inverse += w / need(def.density, 'densitatea ' + def.name, true);
  }
  if (Math.abs(total - 1) > 1e-6) throw Error('Procentele materiilor prime trebuie să însumeze 100%.');
  return { density: 1 / inverse };
}

export function flexBlendPrice(fs, materials) {
  let price = 0;
  for (let m of materials) {
    let def = (fs.materials || []).find((x) => x.id === m.materialId);
    price += m.pct * need(def.eurKg, 'prețul ' + def.name + ' (€/kg)', true);
  }
  return price;
}

var GRAM = 1e-6; // mm² × µm × g/cm³ × 1e-6 = grame

/**
 * Geometria reperului. Dimensiuni în mm, grosimea în µm (un strat), densitatea în g/cm³.
 * Sac / pungă: lățimea W se măsoară pe produsul pliat, de la margine la margine; pliul lateral P și
 * pliul de fund B sunt adâncimea pliului pe o parte. Materialul brut = 2 × (W + 2P) × (L + B) + W × clapă.
 * Decupajul (gura sacoșei maiou sau mânerul) este centrat: în zona fără pliuri taie 2 straturi, peste pliuri 4.
 * Folie: perimetrul este W (plană), 2W (semitub) sau 2 × (W + 2P) (tub).
 */
export function flexGeometry(fs, fam, cfg) {
  let { density } = flexBlend(fs, cfg.materials),
    g = fam.geometry;
  // 2.22.0 · Produsul la kilogram (fără dimensiuni): se vinde pe kg (sau pe rolă după greutatea ei), fără gramaj.
  if (cfg.perKg) {
    let rollKg = cfg.rollKg != null && cfg.rollKg > 0 ? cfg.rollKg : null;
    return {
      geometry: g,
      density,
      pieces: false,
      perKg: true,
      netGrams: null,
      grossGrams: null,
      cutGrams: 0,
      gramsPerMeter: null,
      webGramsPerMeter: null,
      setGrams: null,
      rollKg,
      kgPer: { kg: 1, ...(rollKg ? { rolă: rollKg } : {}) },
    };
  }
  let t = need(cfg.thicknessUm, 'grosimea (µm)', true);
  if (g === 'film') {
    let w = need(cfg.widthMm, 'lățimea (mm)', true),
      structure = cfg.structure || 'flat',
      p = structure === 'tube' ? need(cfg.sideGussetMm ?? 0, 'pliul') : 0;
    if (structure === 'tube' && w <= 2 * p) throw Error('Pliurile nu pot depăși jumătate din lățime.');
    let perimeter = structure === 'flat' ? w : structure === 'semitube' ? 2 * w : 2 * (w + 2 * p),
      gramsPerMeter = perimeter * 1000 * t * density * GRAM,
      rollKg =
        cfg.rollKg != null && cfg.rollKg > 0
          ? cfg.rollKg
          : cfg.rollLengthM != null && cfg.rollLengthM > 0
            ? (cfg.rollLengthM * gramsPerMeter) / 1e3
            : null;
    return {
      geometry: g,
      density,
      pieces: false,
      netGrams: null,
      grossGrams: null,
      cutGrams: 0,
      gramsPerMeter,
      webGramsPerMeter: gramsPerMeter,
      rollKg,
      kgPer: { kg: 1, ...(rollKg ? { rolă: rollKg } : {}) },
    };
  }
  let w = need(cfg.widthMm, 'lățimea (mm)', true),
    l = need(cfg.lengthMm, 'lungimea (mm)', true),
    p = need(cfg.sideGussetMm ?? 0, 'pliul lateral'),
    b = g === 'tshirt' ? 0 : need(cfg.bottomGussetMm ?? 0, 'pliul de fund'),
    f = g === 'tshirt' ? 0 : need(cfg.flapMm ?? 0, 'clapa'),
    cw = need(cfg.cutWidthMm ?? 0, 'lățimea decupajului'),
    cd = need(cfg.cutDepthMm ?? 0, 'adâncimea decupajului'),
    shape = cfg.cutShapePct ?? 1,
    extra = need(cfg.extraGrams ?? 0, 'adaosul de material (g)');
  if (w <= 2 * p) throw Error('Pliurile laterale nu pot depăși jumătate din lățime.');
  if (g === 'tshirt' && (cw <= 0 || cd <= 0))
    throw Error('Completează decupajul gurii sacoșei (lățime și adâncime).');
  if (cw > w) throw Error('Decupajul nu poate fi mai lat decât sacul.');
  if (cd >= l) throw Error('Decupajul nu poate fi mai adânc decât lungimea.');
  if (!(shape > 0 && shape <= 1)) throw Error('Forma decupajului trebuie să fie între 1% și 100%.');
  let center = w - 2 * p,
    gross = 2 * (w + 2 * p) * (l + b) + w * f,
    cut = cw > 0 && cd > 0 ? cd * (2 * Math.min(cw, center) + 4 * Math.max(0, cw - center)) * shape : 0,
    unit = t * density * GRAM,
    grossGrams = gross * unit + extra,
    netGrams = (gross - cut) * unit + extra,
    pps = cfg.piecesPerSet,
    ppr = cfg.piecesPerRoll,
    kgPer = { kg: 1, buc: netGrams / 1e3 };
  if (!(netGrams > 0)) throw Error('Gramajul calculat trebuie să fie pozitiv.');
  if (pps != null) kgPer.set = (whole(pps, 'bucățile dintr-un set') * netGrams) / 1e3;
  if (ppr != null) kgPer['rolă'] = (whole(ppr, 'bucățile dintr-o rolă') * netGrams) / 1e3;
  return {
    geometry: g,
    density,
    pieces: true,
    netGrams,
    grossGrams,
    cutGrams: cut * unit,
    gramsPerMeter: null,
    webGramsPerMeter: 2 * (w + 2 * p) * 1000 * unit,
    setGrams: pps != null ? pps * netGrams : null,
    rollKg: ppr != null ? (ppr * netGrams) / 1e3 : null,
    kgPer,
  };
}

/** Unitățile în care se poate oferta produsul (familia permite, geometria le poate calcula). */
export function flexUnits(fam, geom) {
  // 2.22.0: produsul la kilogram se ofertează întotdeauna pe kg și, cu greutatea rolei, și pe rolă.
  if (geom.perKg) {
    // 2.27.0: aceleași unități, în ordinea grupei (ex. folia stretch: întâi rola).
    let keys = Object.keys(geom.kgPer),
      first = (fam.units || []).filter((u) => keys.includes(u));
    return [...first, ...keys.filter((u) => !first.includes(u))];
  }
  return (fam.units || ['kg']).filter((u) => geom.kgPer[u] != null);
}

export function flexRoute(fam, p) {
  return p.flex.route?.length ? p.flex.route : fam.route || [];
}

/**
 * 2.18.0: productivitatea din fișa utilajului, în unitatea pasului: kg/oră (utilaj în kg) sau buc/minut
 * (utilaj în buc, împărțit la 60). Altă unitate (rolă, set, m/minut) se completează pe pas.
 */
export function flexMachineRate(m, unit) {
  if (!m || !(m.hourlyOutput > 0)) return null;
  if (unit === 'kg/h' && m.outputUnit === 'kg') return m.hourlyOutput;
  if (unit === 'buc/min' && m.outputUnit === 'buc') return m.hourlyOutput / 60;
  return null;
}

/** Unitatea pasului potrivită utilajului ales (kg → kg/oră, buc → buc/minut); altfel rămâne cea a pasului. */
export function flexUnitForMachine(m, current) {
  return m?.outputUnit === 'kg' ? 'kg/h' : m?.outputUnit === 'buc' ? 'buc/min' : current;
}

export function flexStepApplies(s, printed) {
  return s.when === 'always' || (s.when === 'printed' ? printed : !printed);
}

/**
 * Costul pe kilogram de produs finit. Traseul se parcurge de la ultimul pas spre primul: fiecare pas
 * prelucrează ce iese din el împărțit la (1 − rebut); la ultimul pas de confecționare se adaugă decupajul.
 * Pas: cantitatea intrată × (cost orar ÷ kg pe oră) + consumabile + pregătire ÷ cantitatea comandată.
 * Materia primă = kilogramele intrate în primul pas × prețul amestecului × curs.
 */
var perKgRate = (s) =>
  'Pasul „' + s.name + '”: la produsul la kilogram (fără dimensiuni) productivitatea se dă în kg/oră.';

/** Kilogramele pe oră dintr-o viteză în m/minut (lățimea desfășurată a foliei); produsul la kg nu are lățime. */
function webKgHour(geom, s, rate) {
  if (!geom.webGramsPerMeter) throw Error(perKgRate(s));
  return (rate * 60 * geom.webGramsPerMeter) / 1e3;
}

export function flexCost(state, fs, fam, p, geom, c, orderKg) {
  let printed = !!p.flex.printed,
    colors = printed ? whole(p.flex.colors ?? 1, 'numărul de culori') : 0,
    steps = flexRoute(fam, p).filter((s) => flexStepApplies(s, printed));
  if (!steps.length) throw Error('Completează traseul de producție al familiei.');
  let lastConvert = -1;
  steps.forEach((s, i) => s.kind === 'converting' && (lastConvert = i));
  if (geom.cutGrams > 0 && lastConvert < 0)
    throw Error('Traseul nu are pas de confecționare pentru decupaj.');
  let hours = need(c.hours, 'orele de lucru', true),
    salaryHour = need(c.salary, 'salariul lunar') / need(c.days, 'zilele de lucru', true) / hours,
    mealHour = need(c.meal, 'bonurile de masă') / hours,
    elec = need(c.electricity, 'tariful energiei'),
    kgOrder = need(orderKg, 'cantitatea comandată', true),
    out = 1,
    stages = new Array(steps.length),
    salary = 0,
    meal = 0,
    energy = 0;
  for (let i = steps.length - 1; i >= 0; i--) {
    let s = steps[i],
      // 2.22.0: pasul pe o familie de utilaje (media familiei) sau pe un utilaj anume.
      grp = s.machineGroupId
        ? groupAverage(state, s.machineGroupId, {
            accept: (x) => (x.families || []).includes(FLEX_FAMILY),
            rate: (x) => flexMachineRate(x, s.rateUnit),
          })
        : null,
      m = !grp && s.machineId ? (state.machines || []).find((x) => x.id === s.machineId) : null,
      of = grp ? ' (familia de utilaje „' + grp.name + '”)' : '';
    if (!grp && s.machineId && (!m || !m.active))
      throw Error('Utilajul pasului „' + s.name + '” este inactiv sau lipsește.');
    let scrap = s.scrapPct ?? 0;
    if (!(scrap >= 0 && scrap < 1)) throw Error('Rebutul pasului „' + s.name + '” trebuie să fie sub 100%.');
    let input = i === lastConvert && geom.cutGrams > 0 ? (out * geom.grossGrams) / geom.netGrams : out;
    input = input / (1 - scrap);
    // 2.18.0: fără productivitate proprie pe pas, se folosește cea din fișa utilajului (unitate compatibilă).
    let rate = need(
        s.rate ?? (grp ? grp.rate : flexMachineRate(m, s.rateUnit)),
        'productivitatea pasului „' + s.name + '”' + of,
        true,
      ),
      kgHour =
        s.rateUnit === 'kg/h'
          ? rate
          : s.rateUnit === 'buc/min'
            ? geom.pieces
              ? (rate * 60 * geom.grossGrams) / 1e3
              : (() => {
                  throw Error(
                    geom.perKg
                      ? perKgRate(s)
                      : 'Pasul „' + s.name + '”: la folie productivitatea se dă în kg/oră sau m/minut.',
                  );
                })()
            : s.rateUnit === 'm/min'
              ? webKgHour(geom, s, rate)
              : (() => {
                  throw Error('Unitate de productivitate invalidă.');
                })(),
      operators = need(
        s.operators ?? (grp ? grp.operators : m?.operators),
        'operatorii pasului „' + s.name + '”' + of,
      ),
      kw = need(
        s.energyKw ?? (grp ? grp.energyKw : m?.energyKw),
        'consumul pasului „' + s.name + '” (kW)' + of,
      ),
      machineHour = need(
        s.hourlyCost ?? (grp ? grp.hourlyCost : m?.hourlyCost) ?? 0,
        'costul orar al pasului „' + s.name + '”',
      ),
      hoursPerKg = input / kgHour,
      stSalary = operators * salaryHour * hoursPerKg,
      stMeal = operators * mealHour * hoursPerKg,
      stEnergy = kw * elec * hoursPerKg,
      stMachine = machineHour * hoursPerKg,
      stExtra = input * ((s.extraLeiKg ?? 0) + (s.extraPerColor ?? 0) * colors),
      stSetup = ((s.setupLei ?? 0) + (s.setupPerColor ?? 0) * colors) / kgOrder;
    stages[i] = {
      label: s.name,
      // 2.24.0: de unde vin valorile pasului (pentru „din ce se compune” în Costuri; prețul nu se schimbă)
      step: {
        id: s.id ?? null,
        kind: s.kind ?? null,
        rate,
        rateUnit: s.rateUnit,
        operators,
        energyKw: kw,
        hourlyCost: machineHour,
        machineId: m?.id ?? null,
        machineName: m ? m.code || m.name : null,
        groupId: grp?.id ?? null,
        groupName: grp?.name ?? null,
        groupCount: grp?.count ?? null,
        own: {
          rate: s.rate != null,
          operators: s.operators != null,
          energyKw: s.energyKw != null,
          hourlyCost: s.hourlyCost != null,
        },
        extraLeiKg: (s.extraLeiKg ?? 0) + (s.extraPerColor ?? 0) * colors,
        setupLei: (s.setupLei ?? 0) + (s.setupPerColor ?? 0) * colors,
        kgOrder,
      },
      input,
      kgHour,
      salary: stSalary,
      meal: stMeal,
      energy: stEnergy,
      machine: stMachine,
      extra: stExtra,
      setup: stSetup,
      cost: stSalary + stMeal + stEnergy + stMachine + stExtra + stSetup,
    };
    salary += stSalary;
    meal += stMeal;
    energy += stEnergy;
    out = input;
  }
  let processing = 0;
  for (let st of stages) processing += st.cost;
  let pack = flexPackagingCost(fs, fam, p, geom, c);
  return {
    consumption: out,
    material: out * flexBlendPrice(fs, p.flex.materials) * c.fx,
    stages,
    processing,
    salary,
    meal,
    energy,
    packaging: pack.total,
    packagingParts: pack.parts,
  };
}

/** 2.16.0: unitățile în care se poate da „câte intră într-o cutie”; „none” = fără cutie (doar palet + stretch). */
export var FLEX_BOX_UNITS = ['buc', 'set', 'rolă', 'kg', 'none'];

/** Textul regulii de ambalare: „cutie de 30 buc”, „cutie de 20 kg”, „fără cutie (palet + stretch)”. */
export function flexPackingText(pk, leiKg) {
  if (!pk) return leiKg == null ? 'de completat' : fmt(leiKg, 3) + ' lei/kg (valoare fixă)';
  if (pk.unit === 'none') return 'fără cutie (palet + stretch)';
  return 'cutie de ' + (pk.qty == null ? '…' : fmt(pk.qty, pk.qty % 1 ? 2 : 0)) + ' ' + pk.unit;
}

/** Regula de ambalare folosită: a produsului (excepție) sau a familiei; null = valoarea veche în lei/kg. */
export var flexPacking = (fam, p) => p?.flex?.packing ?? fam.packing ?? null;

/**
 * 2.16.0 · Ambalarea pe kilogram, ca la flacoanele PET: cutia (preț + taxa pe ambalaj după greutate) împărțită la
 * kilogramele din cutie (câte bucăți / seturi / role / kg intră într-o cutie × kg pe unitate, din geometrie), plus
 * paletul și stretch-ul (prețuri comune din Cheltuieli → Ambalaje) împărțite la kilogramele de pe palet.
 * Excepții pe produs: altă regulă de cutie sau o valoare manuală în lei/kg. Familiile fără regulă păstrează lei/kg.
 */
export function flexPackagingCost(fs, fam, p, geom, c) {
  let manual = p.flex.packagingLeiKg,
    pk = flexPacking(fam, p);
  if (manual != null || !pk) {
    let v = need(manual ?? fam.packagingLeiKg, 'ambalarea (lei / kg)');
    return { total: v, parts: { Ambalare: v } };
  }
  let tax = need(c.packagingTax, 'taxa de ambalare'),
    box = 0;
  if (pk.unit !== 'none') {
    let per = geom.kgPer[pk.unit];
    if (per == null) {
      // 2.24.0: la prețul incomplet (doar afișare), cutia nepotrivită contează 0 și se arată de completat.
      if (
        lenientMissing(
          null,
          'o ambalare potrivită (familia se ambalează pe ' + pk.unit + ', produsul nu are ' + pk.unit + ')',
        ) == null
      )
        throw Error('Ambalarea se dă pe ' + pk.unit + ', dar produsul nu se poate exprima în această unitate.');
    } else
      box =
      (need(fs.boxPrice, 'prețul cutiei (ambalaje flexibile)') +
        (need(fs.boxGrams, 'greutatea cutiei (ambalaje flexibile)') / 1e3) * tax) /
      (need(pk.qty, 'câte ' + pk.unit + ' intră într-o cutie', true) * per);
  }
  let pallet =
    (need(c.palletPrice, 'prețul paletului') +
      need(c.palletKg, 'greutatea paletului') * tax +
      (need(c.stretchGrams, 'stretchul pe palet') / 1e3) *
        (need(c.stretchPriceKg, 'prețul stretchului') + tax)) /
    flexPalletKg(fam, p);
  return { total: box + pallet, parts: { 'Cutie carton': box, 'Palet și stretch': pallet } };
}

/** Kilogramele pe palet: valoarea proprie a produsului sau a familiei. */
export var flexPalletKg = (fam, p) =>
  need(p?.flex?.kgPerPallet ?? fam.kgPerPallet, 'kilogramele pe palet', true);

/** Prețul Pallex pe palet la flexibile (până se completează, prețul comun din Transport). */
export var flexPallexPrice = (state, fs) =>
  need(fs.pallexPrice ?? state.transportPolicy?.pallexPrice, 'prețul Pallex pe palet (ambalaje flexibile)');

/**
 * Transportul flexibilelor: Pallex, cost fix pe palet oricât cântărește. Paleții se rotunjesc în sus la cantitatea
 * ofertată; în listele generale (fullPallet) se calculează pe palet plin: preț palet ÷ kg pe palet.
 */
export function flexFreight(state, fs, fam, p, quantityKg, fullPallet) {
  let pallet = flexPalletKg(fam, p),
    price = flexPallexPrice(state, fs);
  return fullPallet ? price / pallet : (price * Math.ceil(quantityKg / pallet)) / quantityKg;
}

/** Detaliul transportului (pentru afișare): paleți, kg pe palet, preț pe palet. */
export function flexFreightInfo(state, fs, fam, p, quantityKg, fullPallet) {
  let kg = flexPalletKg(fam, p),
    price = flexPallexPrice(state, fs);
  return {
    kgPerPallet: kg,
    palletPrice: price,
    pallets: fullPallet ? 1 : Math.ceil(quantityKg / kg),
    fullPallet: !!fullPallet,
    leiKg: fullPallet ? price / kg : (price * Math.ceil(quantityKg / kg)) / quantityKg,
  };
}

/** Minimul de fabricație al reperului: null pentru produsele de stoc. */
export function flexMinimum(fam, p) {
  if (p.flex.madeToOrder === false) return null;
  let m = p.flex.minimum || (p.flex.printed ? fam.minimums?.printed : fam.minimums?.unprinted);
  return m && m.qty > 0 ? { qty: m.qty, unit: m.unit, printed: !!p.flex.printed } : null;
}

var fmt = (v, d = 0) =>
  new Intl.NumberFormat('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

/** Cantitatea poziției în kg și în bucăți (bucățile doar la produsele cu bucată). */
export function flexQuantity(geom, unit, quantity) {
  let kg = quantity * geom.kgPer[unit];
  return { kg, pieces: geom.pieces ? (kg * 1e3) / geom.netGrams : null };
}

/** Verificarea minimului: în kg sau în bucăți (sacoșele personalizate se verifică întotdeauna în bucăți). */
export function flexMinimumCheck(geom, min, unit, quantity) {
  let q = flexQuantity(geom, unit, quantity);
  // 2.22.0: produsul la kilogram nu are bucăți: minimul în bucăți nu se poate verifica (nu se aplică).
  min = min && min.unit === 'buc' && geom.perKg ? null : min;
  if (!min) return { ok: true, kg: q.kg, pieces: q.pieces, minInUnit: null, text: '' };
  let ok =
      min.unit === 'buc'
        ? q.pieces != null && Math.floor(q.pieces + 1e-6) >= min.qty
        : q.kg + 1e-9 >= min.qty,
    inUnit =
      min.unit === unit
        ? min.qty
        : min.unit === 'buc'
          ? (min.qty * geom.netGrams) / 1e3 / geom.kgPer[unit]
          : min.qty / geom.kgPer[unit];
  return {
    ok,
    kg: q.kg,
    pieces: q.pieces,
    minInUnit: Math.ceil(inUnit - 1e-9),
    text: flexMinimumText(geom, min),
  };
}

export function flexMinimumText(geom, min) {
  if (!min || (min.unit === 'buc' && geom.perKg)) return '';
  if (min.unit === 'buc')
    return `Comandă minimă: ${fmt(min.qty)} bucăți/reper${min.printed ? ' personalizat' : ''}.`;
  let pcs = geom.pieces ? ` (≈ ${fmt(Math.ceil((min.qty * 1e3) / geom.netGrams))} buc)` : '';
  return `Comandă minimă: ${fmt(min.qty)} kg/reper${min.printed ? ' personalizat' : ''}${pcs}.`;
}

/** Unitatea și cantitatea implicite la ofertare: bucăți la produsele cu bucată, cantitatea = minimul de fabricație. */
export function flexDefaultLine(fs, fam, cfg) {
  let geo = flexGeometry(fs, fam, cfg),
    units = flexUnits(fam, geo),
    unit = geo.pieces && units.includes('buc') ? 'buc' : units[0],
    min = flexMinimum(fam, { flex: { ...cfg, madeToOrder: true } });
  return { unit, quantity: (min ? flexMinimumCheck(geo, min, unit, 1).minInUnit : null) ?? 1000 };
}

/** Descrierea scurtă a configurației, pentru ofertă și fișa clientului. */
// Dimensiunile în notația tehnică: fără separator de mii (1500, nu 1.500).
var dim = (v) => fmt(v).replace(/\./g, '');

/** Materia primă, cum apare în ofertă: denumirea rețetei sau amestecul (cu procente, la mai multe). */
export function flexMaterialText(fs, cfg) {
  let recipe = flexRecipe(fs, cfg.recipeId);
  return recipe
    ? recipe.name
    : (cfg.materials || [])
        .map((m) => {
          let d = (fs.materials || []).find((x) => x.id === m.materialId);
          return (d?.name || m.materialId) + (cfg.materials.length > 1 ? ' ' + fmt(m.pct * 100) + '%' : '');
        })
        .join(' + ');
}

/**
 * Grosimea în specificație: cel mult o zecimală (47,3 µm; 50 µm). Rotunjirea se face explicit, cu o
 * toleranță minimă, ca valorile calculate din gramaj să arate la fel în JS și în PHP.
 */
export function flexThicknessText(t) {
  let r = Math.round(t * 10 + 1e-9) / 10;
  return fmt(r, Math.round(r * 10) % 10 ? 1 : 0) + ' µm';
}

/** Gramele pe micron de grosime (fără adaos): gramajul = grosimea × acest factor + adaosul. */
export function flexGramsPerUm(fs, fam, cfg) {
  try {
    let g = flexGeometry(fs, fam, { ...cfg, thicknessUm: 1, extraGrams: 0 });
    return g.pieces ? g.netGrams : null;
  } catch {
    return null;
  }
}

export function flexSpecText(fs, fam, cfg, geom) {
  // Cu rețetă: în ofertă apare denumirea rețetei (aleasă de noi), nu procentele amestecului.
  let mat = flexMaterialText(fs, cfg),
    parts = [];
  if (cfg.perKg) {
    // 2.22.0 · Produsul la kilogram: fără dimensiuni și gramaj.
    parts.push('la kilogram', mat);
    cfg.printed &&
      parts.push(
        'imprimat' + (cfg.colors ? ' ' + cfg.colors + (cfg.colors === 1 ? ' culoare' : ' culori') : ''),
      );
    geom?.rollKg && parts.push(fmt(geom.rollKg, 2) + ' kg/rolă');
    return parts.join(' · ');
  }

  if (fam.geometry === 'film') {
    let s = FLEX_STRUCTURES.find((x) => x.value === (cfg.structure || 'flat'))?.label.split(' (')[0];
    parts.push(
      s +
        ' ' +
        dim(cfg.widthMm) +
        (cfg.structure === 'tube' && cfg.sideGussetMm ? '+(2x' + dim(cfg.sideGussetMm) + ')' : '') +
        ' mm',
    );
  } else {
    // Notația uzuală: pliurile în paranteze, ex. 320+(2x100)x600 mm; pliul de fund: 300x450+(60) mm.
    let w = dim(cfg.widthMm) + (cfg.sideGussetMm ? '+(2x' + dim(cfg.sideGussetMm) + ')' : ''),
      l = dim(cfg.lengthMm) + (cfg.bottomGussetMm ? '+(' + dim(cfg.bottomGussetMm) + ')' : '');
    parts.push(w + 'x' + l + ' mm');
  }
  parts.push(flexThicknessText(cfg.thicknessUm), mat);
  cfg.printed &&
    parts.push(
      'imprimat' + (cfg.colors ? ' ' + cfg.colors + (cfg.colors === 1 ? ' culoare' : ' culori') : ''),
    );
  if (geom?.pieces) parts.push(fmt(geom.netGrams, 3) + ' g/buc');
  if (cfg.piecesPerSet) parts.push(fmt(cfg.piecesPerSet) + ' buc/set');
  if (cfg.piecesPerRoll) parts.push(fmt(cfg.piecesPerRoll) + ' buc/rolă');
  if (fam.geometry === 'film' && geom?.rollKg) parts.push(fmt(geom.rollKg, 2) + ' kg/rolă');
  return parts.join(' · ');
}

/** Semnătura stabilă a unei configurații (pentru istoric și produse ale clientului). */
export var FLEX_CONFIG_KEYS = [
  'familyId',
  'materials',
  'thicknessUm',
  'widthMm',
  'lengthMm',
  'sideGussetMm',
  'bottomGussetMm',
  'flapMm',
  'cutWidthMm',
  'cutDepthMm',
  'cutShapePct',
  'extraGrams',
  'structure',
  'rollLengthM',
  'rollKg',
  'piecesPerSet',
  'piecesPerRoll',
  'printed',
  'colors',
  'recipeId',
  'perKg',
  'priceFromId',
];
export function flexSignature(cfg) {
  return JSON.stringify(FLEX_CONFIG_KEYS.map((k) => cfg[k] ?? null));
}

// Rețete: amestecuri de materii prime cu nume (ex. „rLDPE Negru”, „Mix menajer”), definite în Ambalaje flexibile.
// Același produs se poate oferta pe mai multe rețete; produsul își păstrează traseul, minimele și adaosurile.

export function flexRecipe(fs, id) {
  return id ? (fs?.recipes || []).find((r) => r.id === id) || null : null;
}

/** Rețetele active care se pot folosi la o familie (lista goală de familii = toate). */
export function flexRecipesFor(fs, familyId) {
  return (fs?.recipes || []).filter(
    (r) =>
      r.active !== false &&
      recipeSections(r).includes('film') &&
      (!r.families?.length || r.families.includes(familyId)),
  );
}

/** Configurația cu materiile prime ale rețetei (rețeta este sursa: dacă se modifică, reperul o urmează). */
export function flexApplyRecipe(fs, cfg) {
  if (!cfg?.recipeId) return cfg;
  let r = flexRecipe(fs, cfg.recipeId);
  if (!r) throw Error('Rețeta reperului nu mai există în Ambalaje flexibile.');
  return { ...cfg, materials: structuredClone(r.materials) };
}

/** Produsul din catalog pe altă rețetă: aceleași dimensiuni, traseu, minime și adaosuri, alt amestec. */
export function flexRecipeProduct(fs, p, recipeId, id) {
  if (p.flex?.priceFromId)
    throw Error('Reperul își ia prețul din produsul la kilogram: rețeta se alege la produsul la kilogram.');
  let r = flexRecipe(fs, recipeId);
  if (!r || r.active === false) throw Error('Rețeta aleasă nu mai este activă.');
  if ((r.families?.length && !r.families.includes(p.flex?.familyId)) || !recipeSections(r).includes('film'))
    throw Error('Rețeta „' + r.name + '” nu se folosește la această familie.');
  return {
    ...p,
    id,
    flex: { ...p.flex, materials: structuredClone(r.materials), recipeId: r.id },
  };
}

/** Pseudo-produs pentru un reper configurat la ofertare (aceleași reguli ca produsele din catalog). */
export function configuredProduct(cfg, name, id) {
  return {
    id,
    name,
    family: FLEX_FAMILY,
    unit: 'kg',
    neck: '',
    grams: null,
    volumeMl: null,
    model: null,
    formula: '',
    active: true,
    reviewed: true,
    markup: {},
    flexCategoryId: cfg.familyId,
    flex: { ...cfg, madeToOrder: true },
  };
}

/**
 * Încadrarea după cantitate: clienții producători (mic / mediu / mare) primesc categoria după cantitatea
 * poziției, în unitatea regulii. Distribuitorii și persoanele fizice nu se reîncadrează.
 */
export function tierSegment(state, p, segment, quantity) {
  if (!FLEX_SEGMENTS_TIERED.includes(segment)) return segment;
  let famId = p.flex?.familyId,
    rules = (state.segmentTiers || []).filter(
      (r) =>
        r.active &&
        r.family === p.family &&
        r.unit === p.unit &&
        (!r.flexFamilyId || r.flexFamilyId === famId),
    ),
    rule = rules.find((r) => r.flexFamilyId) || rules[0];
  if (!rule) return segment;
  return quantity >= rule.large ? 'large' : quantity >= rule.medium ? 'medium' : 'small';
}

export function createSegmentTiers() {
  return [
    {
      id: 'film-kg',
      family: FLEX_FAMILY,
      flexFamilyId: null,
      unit: 'kg',
      medium: 1000,
      large: 5000,
      active: true,
    },
  ];
}

var RESERVED_LABELS = new Set([
  'Materie primă',
  'Rebuturi material',
  'Transport materie primă',
  'Achiziție produs',
  'Ambalare',
  'Capac borcan',
  'Indirecte de producție',
  'Indirecte generale',
  'Profit în formula de bază',
  'Adaos comercial',
  'Transport livrare',
  'Accesorii incluse',
  'Rotunjire',
  'Formula de bază',
  'Alte valori din formulă',
]);
/** Costul fiecărui pas sub denumirea lui (unică, fără să se confunde cu celelalte componente). */
export function flexStageLabels(stages) {
  let out = {};
  flexStageLabelList(stages).forEach((label, i) => (out[label] = stages[i].cost));
  return out;
}

/** Denumirile unice ale pașilor, în ordinea traseului (aceleași chei ca în defalcare). */
export function flexStageLabelList(stages) {
  let seen = new Set();
  return stages.map((st) => {
    let base = (st.label || 'Pas').trim() || 'Pas',
      label = RESERVED_LABELS.has(base) ? base + ' (pas)' : base,
      k = 2;
    while (seen.has(label)) label = base + ' (' + k++ + ')';
    seen.add(label);
    return label;
  });
}

/**
 * 2.22.0 · Produsul la kilogram din care reperul își ia prețul pe kg: aceeași familie flexibilă, același tip de
 * imprimare, fără lanț (produsul la kg își calculează singur prețul). Null = reperul își calculează prețul.
 */
export function flexPriceBase(state, p) {
  let id = p?.flex?.priceFromId;
  if (!id) return null;
  let b = p.__priceBase || (state.products || []).find((x) => x.id === id);
  if (!b) throw Error('Produsul la kilogram din care reperul își ia prețul nu mai există.');
  if (!b.active) throw Error('Produsul la kilogram „' + b.name + '” este inactiv.');
  if (b.family !== FLEX_FAMILY || !b.flex) throw Error('Prețul pe kg se ia doar de la un produs flexibil.');
  if (b.flex.priceFromId)
    throw Error(
      'Produsul „' + b.name + '” își ia și el prețul din alt produs: alege produsul la kilogram de bază.',
    );
  if (!b.flex.perKg)
    throw Error(
      'Prețul pe kg se ia doar dintr-un produs „La kilogram”; „' + b.name + '” este un reper cu dimensiuni.',
    );
  if (b.flex.familyId !== p.flex.familyId)
    throw Error('Produsul la kilogram „' + b.name + '” este din altă familie flexibilă.');
  if (!!b.flex.printed !== !!p.flex.printed)
    throw Error(
      p.flex.printed
        ? 'Reperul este imprimat, iar produsul la kilogram „' +
            b.name +
            '” nu: alege un produs la kilogram imprimat.'
        : 'Produsul la kilogram „' + b.name + '” este imprimat, iar reperul nu.',
    );
  return b;
}

/** Configurația pentru gramaj și specificație: la reperul cu preț din produsul la kg, materia primă este a acestuia. */
export function flexEffectiveConfig(state, p) {
  let b = flexPriceBase(state, p);
  return b ? { ...p.flex, materials: b.flex.materials, recipeId: b.flex.recipeId ?? null } : p.flex;
}

/** Produsele la kilogram care pot da prețul pe kg reperelor unei familii (active, fără preț din alt produs). */
export function flexKgBases(state, familyId, printed) {
  return (state.products || []).filter(
    (b) =>
      b.active &&
      b.family === FLEX_FAMILY &&
      b.flex?.familyId === familyId &&
      b.flex.perKg &&
      !b.flex.priceFromId &&
      (printed == null || !!b.flex.printed === !!printed),
  );
}

/** Ce află agentul despre un produs flexibil: gramaje, unități, minim, specificație (fără costuri). */
export function flexPublic(state, p) {
  let fs = flexSettingsFor(state, p);
  if (!fs) return null;
  try {
    let fam = requireFlexFamily(fs, p),
      cfg = flexEffectiveConfig(state, p),
      geo = flexGeometry(fs, fam, cfg),
      min = flexMinimum(fam, p),
      base = flexPriceBase(state, p);
    return {
      perKg: !!p.flex.perKg,
      priceFrom: base ? { id: base.id, name: base.name } : null,
      familyId: fam.id,
      familyName: fam.name,
      geometry: fam.geometry,
      recipeId: p.flex.recipeId ?? null,
      printed: !!p.flex.printed,
      madeToOrder: p.flex.madeToOrder !== false,
      netGrams: geo.netGrams,
      setGrams: geo.setGrams ?? null,
      rollKg: geo.rollKg ?? null,
      piecesPerSet: p.flex.piecesPerSet ?? null,
      piecesPerRoll: p.flex.piecesPerRoll ?? null,
      kgPer: Object.fromEntries(flexUnits(fam, geo).map((u) => [u, geo.kgPer[u]])),
      minimum: min,
      minimumText: flexMinimumText(geo, min),
      spec: flexSpecText(fs, fam, cfg, geo),
    };
  } catch (e) {
    return { error: e.message };
  }
}

/** Verificarea minimului pe datele publice (agent): aceleași reguli ca pe server. */
export function flexCheckPublic(pub, unit, quantity) {
  if (!pub || pub.error || !pub.kgPer?.[unit] || !(quantity > 0)) return null;
  let geom = { kgPer: pub.kgPer, pieces: pub.netGrams != null, netGrams: pub.netGrams };
  return flexMinimumCheck(geom, pub.minimum, unit, quantity);
}

/** Configurația curată a unui reper (doar câmpurile geometriei), ca pe server. */
export function flexCleanConfig(cfg) {
  // 2.22.0: perKg și priceFromId doar când sunt folosite (configurațiile de dinainte își păstrează forma și cheia).
  return Object.fromEntries(
    FLEX_CONFIG_KEYS.filter((k) => !((k === 'perKg' || k === 'priceFromId') && !cfg[k])).map((k) => [
      k,
      cfg[k] ?? null,
    ]),
  );
}

/**
 * Identitatea reperului (aceeași regulă ca flex_identity în PHP): aceleași dimensiuni, material, imprimare și
 * familie = același produs, indiferent de denumire sau de câmpurile nefolosite de geometrie.
 */
export function flexIdentity(fam, cfg) {
  let n = (v) => (v != null && v !== '' && Number.isFinite(+v) ? Math.round(+v * 1e3) / 1e3 : 0),
    c = flexCleanConfig(cfg),
    g = fam?.geometry,
    printed = !!c.printed,
    out = [
      String(c.familyId),
      n(c.thicknessUm),
      n(c.widthMm),
      printed,
      printed ? Math.trunc(c.colors || 1) : 0,
      c.recipeId || null,
      c.recipeId ? null : (c.materials || []).map((m) => [String(m.materialId ?? ''), n(m.pct)]),
    ];
  if (g === 'film') {
    let s = c.structure || 'flat';
    out.push(s, s === 'tube' ? n(c.sideGussetMm) : 0, n(c.rollLengthM), n(c.rollKg));
  } else {
    let cut = n(c.cutWidthMm) > 0 && n(c.cutDepthMm) > 0;
    out.push(
      n(c.lengthMm),
      n(c.sideGussetMm),
      g === 'tshirt' ? 0 : n(c.bottomGussetMm),
      g === 'tshirt' ? 0 : n(c.flapMm),
      n(c.cutWidthMm),
      n(c.cutDepthMm),
      cut ? n(c.cutShapePct ?? 1) : 1,
      n(c.extraGrams),
      n(c.piecesPerSet),
      n(c.piecesPerRoll),
    );
  }
  // 2.22.0: doar când sunt folosite (reperele existente își păstrează identitatea).
  c.perKg && out.push('perKg');
  c.priceFromId && out.push('from:' + c.priceFromId);
  return JSON.stringify(out);
}

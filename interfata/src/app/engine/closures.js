// Calculatorul pentru închideri (capace, mânere, pompițe, triggere).
// Aceleași formule există pe server în lib/closures.php; cele două trebuie să rămână identice.
import { lenientMissing } from './lenient';
import { groupAverage, isInjectionMachine, unitRate } from './machine-groups';
import { recipeEurKg } from './recipes';

export var CLOSURE_FAMILIES = ['closures', 'dosing'];
export var DEFAULT_CLOSURE_FORMULA = '(material + productie + ambalare) * (1 + indirecte + profit)';

export function createClosureSettings() {
  return {
    version: 1,
    materials: [
      { id: 'hdpe', name: 'HDPE', eurKg: null },
      { id: 'ldpe', name: 'LDPE', eurKg: null },
    ],
    boxPrice: null,
    boxGrams: null,
    sackPrice: null,
    sackGrams: null,
    palletCost: 0,
    boxesPerPallet: null,
    palletsTruck: null,
    palletsTir: null,
    masterbatchEurKg: null,
    formula: DEFAULT_CLOSURE_FORMULA,
  };
}

let need = (v, label, positive = false) => {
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
  };

/** Setările calculatorului, dacă produsul este o închidere și calculatorul este pornit în ediție. */
export function closureSettingsFor(state, p) {
  let cs = state.closureSettings;
  return cs && cs.version === 1 && CLOSURE_FAMILIES.includes(p.family) ? cs : null;
}

export function closureMaterial(cs, p) {
  return cs.materials.find((m) => m.id === p.materialId) || null;
}

/** Produs cumpărat: € / 1.000 buc × curs. Valorile vechi în lei/buc rămân valabile dacă nu există preț în euro. */
export function closurePurchaseCost(p, fx) {
  return p.acquisitionEur1000 != null
    ? (need(p.acquisitionEur1000, 'prețul de achiziție (€/1.000 buc)') * fx) / 1e3
    : need(p.acquisition, 'prețul de achiziție (€/1.000 buc)');
}

/**
 * Materie primă pentru injecție, pe bucată:
 * (gramaj + culee ÷ cavități × (1 − culee reintrodusă)) × preț amestec × curs × rebut,
 * unde amestecul = granule × (1 − masterbatch) + masterbatch × % masterbatch.
 */
export function closureMaterialCost(cs, p, fx, consumption, state) {
  // 2.16.0: cu rețetă (lista comună de materii prime), prețul amestecului vine din rețetă; masterbatch-ul,
  // dacă se folosește, este una dintre materiile prime ale rețetei.
  let m = p.recipeId ? null : closureMaterial(cs, p);
  if (!p.recipeId && !m) throw Error('Alege rețeta de materii prime.');
  let grams = need(p.grams, 'gramajul', true),
    runner = p.runnerGrams ?? 0,
    perPiece =
      runner > 0
        ? grams +
          (need(runner, 'culeea') / need(p.cavities, 'cavitățile matriței', true)) *
            (1 - share(p.regrindPct ?? 0, 'culeea reintrodusă'))
        : grams;
  if (p.recipeId) return (perPiece / 1e3) * recipeEurKg(state, p.recipeId) * fx * consumption;
  let resin = need(m.eurKg, 'prețul ' + m.name + ' (€/kg)', true),
    mb = share(p.masterbatchPct ?? 0, 'procentul de masterbatch'),
    blend =
      mb > 0 ? resin * (1 - mb) + need(cs.masterbatchEurKg, 'prețul masterbatch-ului (€/kg)') * mb : resin;
  return (perPiece / 1e3) * blend * fx * consumption;
}

/**
 * Productivitate: cavități × 3600 ÷ ciclu × eficiență; operatorii, consumul și costul orar
 * vin de la mașină, dacă produsul nu are valori proprii.
 */
export function closureProduction(state, p) {
  // 2.22.0 · Familia de mașini de injecție: operatorii, consumul și costul orar sunt media familiei; productivitatea
  // vine din matriță (cavități și ciclu) sau, fără ele, din media productivității mașinilor familiei.
  let g = p.machineGroupId
      ? groupAverage(state, p.machineGroupId, {
          accept: (m) => isInjectionMachine(m) || (m.families || []).includes(p.family),
          rate: unitRate('buc'),
        })
      : null,
    m = g
      ? { operators: g.operators, energyKw: g.energyKw, hourlyCost: g.hourlyCost, hourlyOutput: g.rate }
      : (state.machines || []).find((e) => e.id === p.machineId),
    of = g ? ' (familia „' + g.name + '”)' : '';
  if (!g && (!m || !m.active)) throw Error('Alege mașina de injecție.');
  let output =
      p.cavities != null || p.cycleSeconds != null
        ? (need(p.cavities, 'cavitățile matriței', true) * 3600) /
          need(p.cycleSeconds, 'ciclul în secunde', true)
        : need(p.hourlyOutput ?? m.hourlyOutput, 'cavitățile și ciclul', true),
    efficiency = p.efficiency ?? 1;
  if (efficiency !== 1) {
    if (share(efficiency, 'eficiența') <= 0) throw Error('Completează eficiența (0–100%).');
    output = output * efficiency;
  }
  return {
    hourlyOutput: output,
    operators: need(p.operators ?? m.operators, 'operatorii pe mașină' + of),
    energyKw: need(p.energyKw ?? m.energyKw, 'consumul mașinii (kW)' + of),
    hourlyCost: need(p.machineHourlyCost ?? m.hourlyCost ?? 0, 'costul orar al mașinii'),
    machine: g ? null : m,
    group: g,
  };
}

/**
 * Costuri de injecție în plus față de salarii și energie, pe bucată:
 * amortizarea mașinii (cost orar ÷ buc/oră), amortizarea matriței (cost × curs ÷ durata de viață),
 * schimbarea matriței (ore × (echipă + energie + cost orar) ÷ lot) și operațiile suplimentare.
 */
export function closureExtraCosts(p, prod, c, fx, teamHour) {
  let machine = prod.hourlyCost > 0 ? prod.hourlyCost / prod.hourlyOutput : 0,
    mold =
      (p.moldCostEur ?? 0) > 0
        ? (p.moldCostEur * fx) / need(p.moldLifePieces, 'durata de viață a matriței (buc)', true)
        : 0,
    setup =
      (p.setupHours ?? 0) > 0
        ? (p.setupHours * (teamHour + prod.energyKw * c.electricity + prod.hourlyCost)) /
          need(p.lotPieces, 'lotul de producție (buc)', true)
        : 0,
    extra = (p.extraPer1000 ?? 0) > 0 ? p.extraPer1000 / 1e3 : 0;
  return { machine, mold, setup, extra };
}

/** Cutie + sac, cu taxa pe ambalaj din Cheltuieli (lei/kg), și opțional paletul, împărțite la bucățile din cutie. */
export function closurePackagingCost(cs, p, c) {
  let units = need(p.boxUnits, 'bucățile în cutie', true),
    tax = need(c.packagingTax, 'taxa de ambalare'),
    cost =
      (need(cs.boxPrice, 'prețul cutiei') +
        (need(cs.boxGrams, 'greutatea cutiei') / 1e3) * tax +
        need(cs.sackPrice, 'prețul sacului') +
        (need(cs.sackGrams, 'greutatea sacului') / 1e3) * tax) /
      units;
  if (cs.palletCost > 0) cost += cs.palletCost / (need(cs.boxesPerPallet, 'cutiile pe palet', true) * units);
  return cost;
}

/** Aceeași ambalare, pe componente, pentru coloanele din Produse (cutie, sac, taxe, palet). */
export function closurePackagingParts(cs, p, c) {
  let units = p.boxUnits,
    tax = c.packagingTax;
  return {
    'Cutie carton': cs.boxPrice / units,
    Sac: cs.sackPrice / units,
    'Taxe ambalaje': ((cs.boxGrams / 1e3) * tax + (cs.sackGrams / 1e3) * tax) / units,
    Palet: cs.palletCost > 0 ? cs.palletCost / (cs.boxesPerPallet * units) : 0,
  };
}

export function closurePacking(cs, p) {
  let units = p.boxUnits ?? null;
  return {
    mode: null,
    label: 'Cutie carton',
    units,
    unitsPerPallet: units != null && cs.boxesPerPallet != null ? units * cs.boxesPerPallet : null,
    truckUnits: null,
  };
}

/** Transport pe bucată: paleți pe transport × cutii pe palet × bucăți în cutie. */
export function closureFreight(state, cs, p, c, delivery, distance, quantity) {
  let palletUnits =
    need(cs.boxesPerPallet, 'cutiile pe palet', true) * need(p.boxUnits, 'bucățile în cutie', true);
  if (delivery === 'pallex')
    return (
      (need(state.transportPolicy?.pallexPrice, 'prețul Pallex pe palet') *
        Math.ceil(quantity / palletUnits)) /
      quantity
    );
  if (delivery === 'truck')
    return (
      (distance * c.truckKm * c.truckReturn) /
      (need(cs.palletsTruck, 'paleții în mașina noastră', true) * palletUnits)
    );
  if (delivery === 'tir')
    return (distance * c.tirKm) / (need(cs.palletsTir, 'paleții în camion', true) * palletUnits);
  throw Error('Transport invalid.');
}

// Filete și compatibilitate. Capacele, pompițele și triggerele se potrivesc după standard;
// mânerele după diametru (28 mm: PCO1810, PCO1881, 28/410; 38 mm: BRC38; 48 mm: BRC48).
export var CLOSURE_STANDARDS = [
  { key: 'PCO1810', label: 'PCO1810', mm: 28 },
  { key: 'PCO1881', label: 'PCO1881', mm: 28 },
  { key: '28/410', label: '28/410', mm: 28 },
  { key: 'BRC38', label: 'BRC38', mm: 38 },
  { key: 'BRC48', label: 'BRC48', mm: 48 },
  { key: '18/410', label: '18/410', mm: 18 },
  { key: '24/410', label: '24/410', mm: 24 },
  { key: 'OIL29/21', label: 'Oil 29/21', mm: 29 },
  { key: '105MM', label: '105mm', mm: 105 },
  // 2.27.0 · din cataloagele de pompițe și capace (canistre, detergent / balsam)
  { key: '33/400', label: '33/400', mm: 33 },
  { key: '40/400', label: '40/400', mm: 40 },
  { key: '38MM', label: '38mm', mm: 38 },
  { key: '42MM', label: '42mm', mm: 42 },
  { key: '45MM', label: '45mm', mm: 45 },
  { key: '48MM', label: '48mm', mm: 48 },
  { key: '50MM', label: '50mm', mm: 50 },
  { key: '60MM', label: '60mm', mm: 60 },
];
export var CLOSURE_KINDS = [
  { value: 'cap', label: 'Capac' },
  { value: 'handle', label: 'Mâner' },
  { value: 'dosing', label: 'Pompiță / trigger / pulverizator' },
];

/** „PCO 1810 (28mm)” -> „PCO1810”; „Oil 29/21” -> „OIL29/21”; „105 mm” -> „105MM”. */
export function standardKey(text) {
  return String(text || '')
    .replace(/\(\s*\d+(?:[.,]\d+)?\s*mm\s*\)/i, '')
    .replace(/\s+/g, '')
    .toUpperCase();
}

export function standardInfo(key) {
  return CLOSURE_STANDARDS.find((s) => s.key === key) || null;
}

export function standardLabel(key) {
  return standardInfo(key)?.label || key;
}

export function closureStandardKey(p) {
  return standardKey(p.standard ?? p.neck);
}

export function closureMm(p) {
  if (p.neckMm != null) return p.neckMm;
  let m = /\(\s*(\d+(?:[.,]\d+)?)\s*mm\s*\)/i.exec(p.neck || '');
  return m ? Number(m[1].replace(',', '.')) : (standardInfo(closureStandardKey(p))?.mm ?? null);
}

export function closureKind(p) {
  return (
    p.closureKind || (p.family === 'dosing' ? 'dosing' : /^m[aâ]ner/i.test(p.name || '') ? 'handle' : 'cap')
  );
}

export function composeNeck(key, mm) {
  let label = standardLabel(key);
  return mm == null || /mm$/i.test(label) ? label : `${label} (${String(mm).replace('.', ',')}mm)`;
}

/** Se potrivește închiderea la flacoanele cu acest standard? */
export function fitsStandard(p, key) {
  if (closureKind(p) === 'handle') {
    let mm = standardInfo(key)?.mm;
    return mm != null && mm === closureMm(p);
  }
  return closureStandardKey(p) === key;
}

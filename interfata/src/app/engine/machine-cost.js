// 2.23.0 · Costul de producție al unui utilaj (sau al „utilajului mediu” al unei familii de utilaje), calculat din
// aceleași valori ca prețul produselor: oamenii (operatori × salariu și bon de masă pe oră, din Cheltuieli, cu valorile
// proprii secției), energia (consumul × tariful) și, dacă e completată, amortizarea + întreținerea pe oră. Pe oră și pe
// unitatea de producție (kg, buc, rolă). Indirectele de producție și generale se adaugă la produs, în formula lui.

import { groupAverage } from './machine-groups';

var fin = (v) => v != null && Number.isFinite(v);

/** Tipul utilajului: operația de producție sau, la „Alte utilaje”, categoria standard în care este. */
export var MACHINE_KINDS = [
  'pet-auto',
  'pet-semi',
  'extrusion-blow',
  'injection',
  'film-extrusion',
  'bag-making',
  'sleeve',
  'utilities',
];
export function machineKind(m) {
  if (m?.process && m.process !== 'other') return m.process;
  return MACHINE_KINDS.includes(m?.categoryId) ? m.categoryId : 'other';
}

/** Cavitățile și stațiile țin doar de matrițe: injecție, suflare PET, extrudare-suflare (flacoane PE / PP). */
export var MOLD_KINDS = ['pet-auto', 'pet-semi', 'extrusion-blow', 'injection'];
export var hasMolds = (m) => MOLD_KINDS.includes(machineKind(m));
/** Utilitățile (compresoare, răcitoare) nu au producție proprie. */
export var isUtility = (m) => machineKind(m) === 'utilities';

/** Valorile din Cheltuieli folosite la cost: generale, cu valorile proprii secției (ca în calculul prețului). */
export function costConfigFor(state, family) {
  return { ...(state?.config || {}), ...((family && state?.expenseOverrides?.[family]) || {}) };
}

/** Costul unei ore de muncă a unui operator: salariu ÷ zile ÷ ore + bon de masă ÷ ore. */
export function personHour(c) {
  if (!(fin(c.salary) && c.days > 0 && c.hours > 0)) return null;
  return c.salary / c.days / c.hours + (fin(c.meal) ? c.meal / c.hours : 0);
}

/**
 * Costul de producție: { people, energy, amort, perHour, perUnit, missing[] } în lei pe oră (perUnit în lei pe
 * unitatea de producție). `amort` = amortizare + întreținere (0 dacă nu e completată: nu intră în calcul).
 */
export function productionCost(state, { operators, energyKw, hourlyCost, rate, unit, family }) {
  let c = costConfigFor(state, family),
    ph = personHour(c),
    people = fin(operators) && ph != null ? operators * ph : null,
    energy = fin(energyKw) && fin(c.electricity) ? energyKw * c.electricity : null,
    amort = fin(hourlyCost) && hourlyCost > 0 ? hourlyCost : 0,
    missing = [];
  fin(operators) || missing.push('operatorii');
  fin(energyKw) || missing.push('consumul');
  ph == null && missing.push('salariul (Cheltuieli → Personal)');
  fin(c.electricity) || missing.push('tariful energiei (Cheltuieli → Energie)');
  let perHour = people != null && energy != null ? people + energy + amort : null,
    perUnit = perHour != null && fin(rate) && rate > 0 ? perHour / rate : null;
  perHour != null && perUnit == null && missing.push('productivitatea');
  return { people, energy, amort, perHour, perUnit, rate, unit, personHour: ph, kwh: c.electricity, missing };
}

/** Costul de producție al unui utilaj (secția: prima familie de produse a utilajului). */
export function machineProductionCost(state, m) {
  return productionCost(state, {
    operators: m.operators,
    energyKw: m.energyKw,
    hourlyCost: m.hourlyCost,
    rate: m.hourlyOutput,
    unit: m.outputUnit,
    family: (m.families || [])[0],
  });
}

/**
 * Costul de producție al „utilajului mediu” al familiei de utilaje, pe fiecare unitate de producție a membrilor
 * (aceleași medii ca în calculul prețului: operatori, consum, amortizare, productivitate).
 */
export function groupProductionCost(state, g, unit) {
  let avg;
  try {
    avg = groupAverage(state, g.id, {
      rate: (m) =>
        (m.outputUnit || null) === (unit || null) && fin(m.hourlyOutput) && m.hourlyOutput > 0
          ? m.hourlyOutput
          : null,
    });
  } catch {
    return null;
  }
  let fam = {};
  for (let m of avg.members) for (let f of (m.families || []).slice(0, 1)) fam[f] = (fam[f] || 0) + 1;
  let family = Object.entries(fam).sort((a, b) => b[1] - a[1])[0]?.[0];
  return productionCost(state, {
    operators: avg.operators,
    energyKw: avg.energyKw,
    hourlyCost: avg.hourlyCost,
    rate: avg.rate,
    unit,
    family,
  });
}

/** Costul pe unitate, ca text: la bucăți pe 1.000 buc (valorile pe bucată sunt prea mici). */
export function unitCostParts(perUnit, unit) {
  if (perUnit == null) return null;
  return unit === 'buc'
    ? { value: perUnit * 1e3, label: 'lei / 1.000 buc' }
    : { value: perUnit, label: 'lei / ' + (unit || 'UM') };
}

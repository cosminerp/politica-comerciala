// 2.22.0 · Familii de utilaje. Un produs (sau un pas din traseul unui produs flexibil) se calculează pe media unei
// familii de utilaje (oferta comercială obișnuită) sau pe un utilaj anume (când prețul se negociază „la sânge”).
// Media este aritmetică, fără ponderare, peste utilajele active ale familiei potrivite produsului:
//  - productivitatea, în unitatea produsului / pasului, din utilajele care o au completată;
//  - operatorii și consumul (kW), din utilajele care le au completate;
//  - costul orar, din toate utilajele (necompletat = 0, ca la un utilaj ales direct).
// Aceleași reguli pe server (lib/machine_groups.php); cele două trebuie să rămână identice.

import { flexStepApplies } from './flex';

export function machineGroups(state) {
  return state?.machineGroups || [];
}

export function machineGroup(state, id) {
  return id ? machineGroups(state).find((g) => g.id === id) || null : null;
}

var finite = (v) => v != null && Number.isFinite(v);
var mean = (list) => (list.length ? list.reduce((s, v) => s + v, 0) / list.length : null);

/** Utilajele active ale familiei care trec filtrul (compatibile cu produsul sau pasul), în ordinea din Utilaje. */
export function groupMembers(state, g, accept) {
  let ids = new Set(g?.machineIds || []);
  return (state?.machines || []).filter((m) => ids.has(m.id) && m.active && (!accept || accept(m)));
}

/**
 * „Utilajul mediu” al familiei, pentru calcul. `rate(m)` dă productivitatea unui utilaj în unitatea cerută
 * (null = necompletată sau în altă unitate). Erorile spun ce lipsește și unde se completează.
 */
export function groupAverage(state, id, { accept, rate } = {}) {
  let g = machineGroup(state, id);
  if (!g) throw Error('Familia de utilaje aleasă nu mai există. Alege altă familie sau un utilaj.');
  if (g.active === false) throw Error('Familia de utilaje „' + g.name + '” este inactivă.');
  let members = groupMembers(state, g, accept);
  if (!members.length)
    throw Error('Familia de utilaje „' + g.name + '” nu are utilaje active potrivite pentru acest produs.');
  let rates = rate ? members.map(rate).filter((v) => finite(v) && v > 0) : [],
    ops = members.map((m) => m.operators).filter(finite),
    kw = members.map((m) => m.energyKw).filter(finite);
  return {
    id: g.id,
    name: g.name,
    count: members.length,
    members,
    rate: mean(rates),
    rateCount: rates.length,
    operators: mean(ops),
    operatorsCount: ops.length,
    energyKw: mean(kw),
    energyCount: kw.length,
    hourlyCost: mean(members.map((m) => (finite(m.hourlyCost) ? m.hourlyCost : 0))),
  };
}

/** Mașinile de injecție (aceeași regulă ca în Produse → Injecție). */
export var isInjectionMachine = (m) => m.categoryId === 'injection' || m.process === 'injection';

/** Productivitatea unui utilaj în unitatea produsului (fără unitate pe utilaj = aceeași unitate). */
export var unitRate = (unit) => (m) =>
  (!m.outputUnit || m.outputUnit === unit) && finite(m.hourlyOutput) && m.hourlyOutput > 0
    ? m.hourlyOutput
    : null;

/** Textul scurt al familiei, pentru tabele: „Familia Extrudere · medie din 6 utilaje”. */
export function groupLabel(state, id) {
  let g = machineGroup(state, id);
  if (!g) return 'familie inexistentă';
  let n = groupMembers(state, g).length;
  return 'Familia ' + g.name + ' · ' + n + (n === 1 ? ' utilaj' : ' utilaje');
}

/**
 * 2.22.0 · Produsul calculat pe un utilaj anume din familia lui (negocierea pe utilaj): aceeași configurație, cu
 * utilajul în locul familiei (la produs sau la pașii traseului flexibil din acea familie). Null = utilajul nu este
 * în familiile folosite de produs.
 */
export function onMachine(state, p, machineId) {
  // Reperul cu prețul din produsul la kg: utilajul se aplică produsului la kg (de acolo vine prețul pe kg).
  if (p.flex?.priceFromId) {
    let base = (state.products || []).find((x) => x.id === p.flex.priceFromId),
      b = base && !base.flex?.priceFromId ? onMachine(state, base, machineId) : null;
    return b ? { ...p, __priceBase: b } : null;
  }
  let inGroup = (gid) => !!gid && (machineGroup(state, gid)?.machineIds || []).includes(machineId);
  if (p.machineGroupId) {
    if (!inGroup(p.machineGroupId)) return null;
    // Injecție: ciclul reperului pe acea mașină, dacă este completat în productivitatea pe mașini.
    let r = p.machineRates?.[machineId],
      cyc =
        r && r.cycleSeconds != null ? { cycleSeconds: r.cycleSeconds, efficiency: r.efficiency ?? null } : {};
    return { ...p, ...cyc, machineGroupId: null, machineId, productionMode: 'fixed' };
  }
  if (p.flex) {
    let fam = (state.flexSettings?.families || []).find((f) => f.id === p.flex.familyId),
      route = p.flex.route?.length ? p.flex.route : fam?.route || [];
    if (!route.some((s) => inGroup(s.machineGroupId))) return null;
    return {
      ...p,
      flex: {
        ...p.flex,
        route: route.map((s) =>
          inGroup(s.machineGroupId) ? { ...s, machineGroupId: null, machineId } : { ...s },
        ),
      },
    };
  }
  return null;
}

/** Utilajele din familiile folosite de produs (pentru negocierea pe utilaj), fără dubluri. */
export function machinesForNegotiation(state, p) {
  if (p.flex?.priceFromId) {
    let base = (state.products || []).find((x) => x.id === p.flex.priceFromId);
    return base && !base.flex?.priceFromId ? machinesForNegotiation(state, base) : [];
  }
  let ids = [],
    closure = ['closures', 'dosing'].includes(p.family),
    fam = p.flex ? 'film' : p.family,
    accept = (m) => (closure && isInjectionMachine(m)) || (m.families || []).includes(fam);
  let add = (gid) => {
    let g = machineGroup(state, gid);
    for (let m of groupMembers(state, g, accept)) ids.includes(m.id) || ids.push(m.id);
  };
  if (p.machineGroupId) add(p.machineGroupId);
  else if (p.flex) {
    let fam = (state.flexSettings?.families || []).find((f) => f.id === p.flex.familyId),
      route = p.flex.route?.length ? p.flex.route : fam?.route || [];
    // Doar pașii care se aplică reperului (imprimarea doar la cele imprimate).
    route.forEach((s) => s.machineGroupId && flexStepApplies(s, !!p.flex.printed) && add(s.machineGroupId));
  }
  return ids.map((id) => state.machines.find((m) => m.id === id));
}

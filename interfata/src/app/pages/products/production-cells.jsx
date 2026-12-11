import { NativeSelect, UnitNumberInput } from '../../components/ui/form-controls';
import { formatNumber } from '../../lib/format';
import {
  FLEX_FAMILY,
  FLEX_RATE_UNITS,
  flexMachineRate,
  flexStepApplies,
  flexUnitForMachine,
} from '../../engine/flex';
import { editFlexSettings, flexView } from '../flex-settings';
import { MadeToggle, chooseClosureMachine, editProduct, isInjectionMachine } from './closures-table';
import { groupAverage, groupMembers, machineGroup } from '../../engine/machine-groups';
import { productionCost } from '../../engine/machine-cost';
import { FLEX_ACCEPT, MachineLink, machineChoiceOptions } from '../machine-groups-panel';
import '../machine-groups.css';
import { focusTo } from '../../lib/focus';
import { CalcValue } from '../../components/CalcValue';
import { LINK } from '../../lib/calc-explain';
import { explainProductionCost } from '../machine-cost-ui';

export { MachineLink };

// 2.18.0 · Coloana „Utilaj și producție” la fel pentru toate familiile din Produse: utilajul se alege din listă și
// productivitatea se scrie direct în tabel (ca la PET). Injecție: mașina, cavitățile și ciclul. Flexibile: utilajul și
// productivitatea fiecărui pas al traseului; o modificare pe rând devine traseul propriu al produsului (excepție),
// „Preia traseul familiei” revine la familie.

/** Capace, mânere, pompițe fabricate: mașina de injecție, cavitățile și ciclul, cu productivitatea rezultată. */
export function ClosureMachineCell({ state, edit, locked, p, rates, go }) {
  let machines = (state.machines || []).filter(
      (m) => (m.active && isInjectionMachine(m)) || m.id === p.machineId,
    ),
    set = (fn) => editProduct(edit, p.id, (x) => (fn(x), (x.reviewed = false))),
    value = p.machineGroupId ? 'g:' + p.machineGroupId : p.machineId || 'none';
  return (
    <div className="production-cell" data-production="injection">
      <NativeSelect
        label={'Mașina de injecție pentru ' + p.name}
        disabled={locked}
        value={value}
        options={[
          { value: 'none', label: 'Alege mașina sau familia' },
          ...machineChoiceOptions(
            state,
            machines.map((m) => ({ value: m.id, label: m.name + (m.active ? '' : ' · inactiv') })),
            (m) => isInjectionMachine(m) || (m.families || []).includes(p.family),
            value,
          ),
        ]}
        onChange={(v) => set((x) => chooseClosureMachine(x, v))}
      />
      <MachineLink state={state} go={go} machineId={p.machineId} groupId={p.machineGroupId} />
      <div className="production-pair">
        <UnitNumberInput
          unit="cav."
          integer
          label={'Cavități ' + p.name}
          disabled={locked}
          value={p.cavities ?? null}
          placeholder="—"
          onChange={(v) => set((x) => (x.cavities = v))}
        />
        <UnitNumberInput
          unit="s ciclu"
          label={'Ciclu ' + p.name}
          disabled={locked}
          value={p.cycleSeconds ?? null}
          placeholder="—"
          onChange={(v) =>
            set((x) => {
              x.cycleSeconds = v;
              x.machineId &&
                (x.machineRates = {
                  ...(x.machineRates || {}),
                  [x.machineId]: { cycleSeconds: v, efficiency: x.efficiency ?? null },
                });
            })
          }
        />
      </div>
      <small className="factory-machine-specs">
        {rates?.hourlyOutput
          ? formatNumber(rates.hourlyOutput * 24, 0) + ' buc / 24 h'
          : 'productivitate de completat'}
        {rates
          ? ' · ' + formatNumber(rates.operators, 2) + ' op. · ' + formatNumber(rates.energyKw, 1) + ' kW'
          : ''}
      </small>
    </div>
  );
}

/** Produs cumpărat: aceeași coloană, cu comutatorul fabricat / cumpărat (capace și pompițe: și setările injecției). */
export function PurchaseCell({ state, edit, locked, p, closure }) {
  let set = (v) =>
    edit((s) => {
      let x = s.products.find((y) => y.id === p.id);
      x && ((x.model = v ? 'purchase' : null), (x.reviewed = false));
    });
  return (
    <div className="production-cell" data-production="purchase">
      {closure ? (
        <MadeToggle state={state} edit={edit} locked={locked} p={p} />
      ) : (
        <div className="closure-toggle" role="group" aria-label={'Cum obținem ' + p.name}>
          <button type="button" disabled={locked} aria-pressed={false} onClick={() => set(false)}>
            Fabricat
          </button>
          <button type="button" disabled={locked} aria-pressed={true} onClick={() => set(true)}>
            Cumpărat
          </button>
        </div>
      )}
    </div>
  );
}

var KIND_HINT = {
  extrusion: /extrud/i,
  printing: /imprim|tipar|flexo/i,
  converting: /sud|confec|rolat|t[aă]iere|decup|pung|sac/i,
};

/** Utilajele pentru un pas flexibil: cele de la Ambalaje flexibile, întâi cele potrivite tipului pasului. */
export function flexStepMachines(state, step) {
  let cats = Object.fromEntries((state.machineCategories || []).map((c) => [c.id, c.name])),
    rx = KIND_HINT[step.kind],
    fit = (m) => !!rx && rx.test((cats[m.categoryId] || '') + ' ' + m.name + ' ' + (m.process || '')),
    list = (state.machines || []).filter(
      (m) => (m.active && (m.families || []).includes(FLEX_FAMILY)) || m.id === step.machineId,
    );
  return [...list.filter(fit), ...list.filter((m) => !fit(m))];
}

var rateUnitLabel = (u) => FLEX_RATE_UNITS.find((x) => x.value === u)?.label || u;

/** Productivitatea afișată ca indiciu: cea din fișa utilajului, în unitatea pasului. */
export function machineRateHint(m, unit) {
  let r = flexMachineRate(m, unit);
  return r == null ? null : formatNumber(r, r % 1 ? 1 : 0);
}

/**
 * Alegerea utilajului pe pas: unitatea se potrivește utilajului, iar productivitatea vine din fișa lui.
 * 2.22.0: „g:<id>” = familia de utilaje: unitatea celor mai multe utilaje din familie, productivitatea = media lor.
 */
export function chooseStepMachine(state, step, machineId) {
  if (machineId?.startsWith('g:')) {
    let gid = machineId.slice(2),
      members = groupMembers(state, machineGroup(state, gid), FLEX_ACCEPT),
      count = {};
    for (let m of members) m.outputUnit && (count[m.outputUnit] = (count[m.outputUnit] || 0) + 1);
    let top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0],
      unit = flexUnitForMachine(top ? { outputUnit: top } : null, step.rateUnit),
      avg = stepGroupAverage(state, { ...step, machineGroupId: gid, rateUnit: unit });
    return {
      machineGroupId: gid,
      machineId: null,
      rateUnit: unit,
      rate: avg?.rate != null ? null : step.rate,
    };
  }
  let m = (state.machines || []).find((x) => x.id === machineId) || null,
    unit = flexUnitForMachine(m, step.rateUnit);
  return {
    machineId: m ? m.id : null,
    machineGroupId: null,
    rateUnit: unit,
    rate: m && flexMachineRate(m, unit) != null ? null : step.rate,
  };
}

/** Media familiei de utilaje a pasului (pentru indicii); null dacă familia lipsește sau nu are utilaje potrivite. */
export function stepGroupAverage(state, s) {
  if (!s.machineGroupId) return null;
  try {
    return groupAverage(state, s.machineGroupId, {
      accept: FLEX_ACCEPT,
      rate: (m) => flexMachineRate(m, s.rateUnit),
    });
  } catch {
    return null;
  }
}

/** Indiciile pasului (din utilaj sau din media familiei): productivitate, operatori, consum, cost orar. */
export function stepHints(state, s) {
  let g = stepGroupAverage(state, s),
    m = !g && s.machineId ? (state.machines || []).find((x) => x.id === s.machineId) : null,
    f = (v, d) => (v == null ? null : formatNumber(v, d ?? (v % 1 ? 2 : 0)));
  return g
    ? {
        rate: f(g.rate, 1),
        operators: f(g.operators, 2),
        energy: f(g.energyKw, 1),
        cost: f(g.hourlyCost, 2),
        group: g,
      }
    : {
        rate: machineRateHint(m, s.rateUnit),
        operators: m?.operators != null ? f(m.operators, 2) : null,
        energy: m?.energyKw != null ? f(m.energyKw, 1) : null,
        cost: f(m?.hourlyCost ?? 0, 2),
        machine: m,
      };
}

/**
 * 2.23.0 · Costul de producție al pasului (oameni + energie + amortizare, dacă e completată), pe oră și, la
 * productivitatea în kg/oră, pe kilogram. Valorile pasului au prioritate; altfel cele ale utilajului / familiei.
 */
export function stepProductionCost(state, s) {
  let g = stepGroupAverage(state, s),
    m = !g && s.machineId ? (state.machines || []).find((x) => x.id === s.machineId) : null,
    rate = s.rate ?? (g ? g.rate : flexMachineRate(m, s.rateUnit));
  return productionCost(state, {
    operators: s.operators ?? (g ? g.operators : m?.operators),
    energyKw: s.energyKw ?? (g ? g.energyKw : m?.energyKw),
    hourlyCost: s.hourlyCost ?? (g ? g.hourlyCost : m?.hourlyCost) ?? 0,
    rate: s.rateUnit === 'kg/h' ? rate : null,
    unit: 'kg',
    family: FLEX_FAMILY,
  });
}

/** 2.24.0: din ce se compune costul pasului; valorile proprii ale pasului (căsuțele de deasupra), altfel utilajul. */
function explainStepCost(state, s, c) {
  let g = stepGroupAverage(state, s),
    m = !g && s.machineId ? (state.machines || []).find((x) => x.id === s.machineId) : null,
    field = (key, label, mf) =>
      s[key] != null || (!g && !m)
        ? LINK.here(label + ' · pasul ' + s.name, '[aria-label="' + CSS.escape(label + ' · ' + s.name) + '"]')
        : g
          ? LINK.group(s.machineGroupId, 'Familia de utilaje (media)')
          : LINK.machine(m.id, mf, 'Fișa utilajului · ' + (m.code || m.name));
  return explainProductionCost(
    c,
    {
      operators: s.operators ?? (g ? g.operators : m?.operators),
      energyKw: s.energyKw ?? (g ? g.energyKw : m?.energyKw),
      hourlyCost: s.hourlyCost ?? (g ? g.hourlyCost : m?.hourlyCost),
      rate: c.rate,
      unit: 'kg',
      family: FLEX_FAMILY,
    },
    {
      operators: field('operators', 'Operatori', 'operators'),
      energyKw: field('energyKw', 'Consum', 'energyKw'),
      hourlyCost: field('hourlyCost', 'Amortizare + întreținere', 'hourlyCost'),
      rate: field('rate', 'Productivitate', 'hourlyOutput'),
    },
    {
      title: 'Cost pas · ' + s.name,
      subtitle:
        'Traseul familiei · valorile pasului au prioritate, altfel ale utilajului / familiei de utilaje',
    },
  );
}

/** Rândul cu costul pasului, sub câmpurile lui. */
export function StepCost({ state, s }) {
  let c = stepProductionCost(state, s),
    explain = () => explainStepCost(state, s, stepProductionCost(state, s));
  if (c.perHour == null)
    return (
      <CalcValue id="step-cost" explain={explain}>
        <small className="step-cost mg-missing">
          Cost pas: de completat ({c.missing.slice(0, 2).join(', ')})
        </small>
      </CalcValue>
    );
  return (
    <CalcValue id="step-cost" explain={explain}>
      <small className="step-cost" data-step-cost={c.perHour.toFixed(4)}>
        {'Cost pas: '}
        <b>{formatNumber(c.perHour, 2)} lei / oră</b>
        {' (oameni ' + formatNumber(c.people, 2) + ' + energie ' + formatNumber(c.energy, 2)}
        {c.amort > 0 ? ' + amortizare ' + formatNumber(c.amort, 2) : ''}
        {')'}
        {c.perUnit != null ? (
          <>
            {' · '}
            <b>{formatNumber(c.perUnit, 4)} lei / kg</b>
          </>
        ) : (
          ' · pe kg după reper (viteză în ' + rateUnitLabel(s.rateUnit) + ')'
        )}
      </small>
    </CalcValue>
  );
}

/** Opțiunile utilajului pe pas: familiile de utilaje, apoi utilajele potrivite pasului. */
export function stepMachineOptions(state, s, emptyLabel) {
  let value = s.machineGroupId ? 'g:' + s.machineGroupId : s.machineId || '';
  return [
    { value: '', label: emptyLabel },
    ...machineChoiceOptions(
      state,
      flexStepMachines(state, s).map((x) => ({
        value: x.id,
        label: (x.code || x.name) + (x.active ? '' : ' · inactiv'),
      })),
      FLEX_ACCEPT,
      value,
    ),
  ];
}

/**
 * 2.22.0 · Reperul cu prețul pe kg din produsul la kilogram: în locul traseului, legătura spre produsul la kg (de acolo
 * vin rețeta, utilajele și regulile); reperul dă doar greutatea bucății / rolei.
 */
export function PriceFromCell({ state, p, go }) {
  let b = (state.products || []).find((x) => x.id === p.flex?.priceFromId);
  return (
    <div className="production-cell" data-production="price-from">
      <small className="factory-machine-specs">Prețul pe kg din produsul la kg</small>
      {b ? (
        <button
          type="button"
          className="mg-link"
          data-price-from={b.id}
          onClick={() => focusTo(go, 'costs', { productId: b.id })}
        >
          {b.name}
        </button>
      ) : (
        <b className="factory-ro-missing">Produsul la kg nu mai există</b>
      )}
      <small className="factory-machine-specs">utilajele și traseul sunt ale produsului la kg</small>
    </div>
  );
}

/** Flexibile: utilajul și productivitatea fiecărui pas aplicabil, direct în tabel. */
export function FlexRouteEditCell({ state, edit, locked, p, go }) {
  let fs = flexView(state),
    fam = fs.families.find((f) => f.id === p.flex.familyId),
    own = !!p.flex.route?.length,
    route = own ? p.flex.route : fam?.route || [],
    steps = route.filter((s) => flexStepApplies(s, !!p.flex.printed)),
    setStep = (id, patch) =>
      editFlexSettings(edit, (f, s) => {
        let x = s.products.find((y) => y.id === p.id),
          base = f.families.find((y) => y.id === x?.flex.familyId);
        if (!x) return;
        x.flex.route?.length || (x.flex.route = structuredClone(base?.route || []));
        let st = x.flex.route.find((y) => y.id === id);
        st && Object.assign(st, patch);
        x.reviewed = false;
      });
  if (!steps.length)
    return <b className="factory-ro-missing">Traseul familiei de completat (Ambalaje flexibile)</b>;
  return (
    <div className="production-cell flex-route-cell" data-production="flex">
      {steps.map((s) => {
        let hint = stepHints(state, s).rate;
        return (
          <div key={s.id} className="flex-step-line" data-step={s.name}>
            <span className="flex-step-name">{s.name}</span>
            <NativeSelect
              label={'Utilaj · ' + s.name + ' · ' + p.name}
              disabled={locked}
              value={s.machineGroupId ? 'g:' + s.machineGroupId : s.machineId || ''}
              options={stepMachineOptions(state, s, 'fără utilaj')}
              onChange={(v) => setStep(s.id, chooseStepMachine(state, s, v))}
            />
            <UnitNumberInput
              unit={rateUnitLabel(s.rateUnit).replace(' / ', '/')}
              label={'Productivitate · ' + s.name + ' · ' + p.name}
              disabled={locked}
              value={s.rate ?? null}
              placeholder={hint ?? 'de completat'}
              onChange={(v) => setStep(s.id, { rate: v })}
            />
            <MachineLink state={state} go={go} machineId={s.machineId} groupId={s.machineGroupId} />
          </div>
        );
      })}
      <div className="factory-machine-note">
        <span>{own ? 'Traseu propriu produsului' : 'Traseul familiei ' + (fam?.name || '')}</span>
        {own && (
          <button
            disabled={locked}
            onClick={() =>
              editFlexSettings(edit, (_, s) => {
                let x = s.products.find((y) => y.id === p.id);
                x && ((x.flex.route = null), (x.reviewed = false));
              })
            }
          >
            Preia traseul familiei
          </button>
        )}
      </div>
    </div>
  );
}

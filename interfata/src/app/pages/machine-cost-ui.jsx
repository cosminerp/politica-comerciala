import { formatNumber } from '../lib/format';
import { focusTo } from '../lib/focus';
import { machineProductionCost, unitCostParts } from '../engine/machine-cost';
import './machine-groups.css';
import { CalcValue } from '../components/CalcValue';
import { LINK, nf } from '../lib/calc-explain';

/**
 * 2.24.0 · Costul de producție pe oră (oameni + energie + amortizare) și pe unitate, cu legăturile spre fiecare
 * valoare: operatorii / consumul / amortizarea / productivitatea (`links`) și salariul / tariful energiei (Cheltuieli).
 * `v` = valorile folosite: { operators, energyKw, hourlyCost, rate, unit, family }.
 */
export function explainProductionCost(c, v, links, head) {
  let fam = v.family;
  return {
    ...head,
    value:
      c.perHour == null
        ? null
        : nf(c.perHour, 2) +
          ' lei / oră' +
          (c.perUnit != null
            ? ' · ' + nf(c.perUnit, c.perUnit < 1 ? 4 : 3) + ' lei / ' + (v.unit || 'unitate')
            : ''),
    formula:
      'Cost pe oră = operatori × cost oră-om + consum (kW) × tarif energie + amortizare; pe unitate: ÷ productivitate',
    rows: [
      {
        label: 'Oameni',
        value: c.people == null ? 'de completat' : nf(c.people, 2) + ' lei / oră',
        detail:
          (v.operators == null ? 'operatorii de completat' : nf(v.operators, 2) + ' operatori') +
          ' × ' +
          (c.personHour == null ? 'cost oră-om de completat' : nf(c.personHour, 2) + ' lei / oră-om') +
          ' (salariu ÷ zile ÷ ore + bon ÷ ore)',
        links: [links.operators, LINK.staff(fam)],
      },
      {
        label: 'Energie',
        value: c.energy == null ? 'de completat' : nf(c.energy, 2) + ' lei / oră',
        detail:
          (v.energyKw == null ? 'consumul de completat' : nf(v.energyKw, 1) + ' kW') +
          ' × ' +
          (c.kwh == null ? 'tarif de completat' : nf(c.kwh, 3) + ' lei / kWh'),
        links: [links.energyKw, LINK.energy(fam)],
      },
      {
        label: 'Amortizare + întreținere',
        value: nf(c.amort || 0, 2) + ' lei / oră',
        detail: c.amort > 0 ? '' : 'necompletată · nu intră în calcul (opțională)',
        links: [links.hourlyCost],
      },
      {
        label: 'Productivitate',
        value: v.rate > 0 ? nf(v.rate, v.rate % 1 ? 1 : 0) + ' ' + (v.unit || '') + ' / oră' : 'de completat',
        detail: c.perUnit != null ? 'cost pe unitate = cost pe oră ÷ productivitate' : '',
        links: [links.rate],
      },
    ],
    missing: (c.missing || []).map((m) => ({
      label: 'Completează ' + m + '.',
      link: /salari/.test(m)
        ? LINK.staff(fam)
        : /energiei/.test(m)
          ? LINK.energy(fam)
          : /operator/.test(m)
            ? links.operators
            : /consum/.test(m)
              ? links.energyKw
              : links.rate,
    })),
  };
}

export function explainMachineCost(state, m) {
  return explainProductionCost(
    machineProductionCost(state, m),
    {
      operators: m.operators,
      energyKw: m.energyKw,
      hourlyCost: m.hourlyCost,
      rate: m.hourlyOutput,
      unit: m.outputUnit,
      family: (m.families || [])[0],
    },
    {
      operators: LINK.machine(m.id, 'operators', 'Fișa utilajului · operatori'),
      energyKw: LINK.machine(m.id, 'energyKw', 'Fișa utilajului · consum'),
      hourlyCost: LINK.machine(m.id, 'hourlyCost', 'Fișa utilajului · amortizare'),
      rate: LINK.machine(m.id, 'hourlyOutput', 'Fișa utilajului · productivitate'),
    },
    { title: 'Cost de producție · ' + (m.code || m.name), subtitle: 'Utilaj · fără cheltuielile indirecte' },
  );
}

// 2.23.0 · Costul de producție al utilajului, calculat (nu se introduce): oamenii + energia (+ amortizarea, dacă e
// completată), pe oră și pe unitatea de producție. Aceleași valori ca în prețul produselor; indirectele se adaugă la
// produs, în formula lui.

var f2 = (v, d = 2) => (v == null ? '—' : formatNumber(v, d));

/** Celula din tabelul Utilaje: lei/oră și lei/UM, sau ce lipsește. */
export function MachineCostCell({ state, m }) {
  let c = machineProductionCost(state, m),
    u = unitCostParts(c.perUnit, c.unit);
  if (c.perHour == null)
    return (
      <CalcValue id="machine-cost" block explain={() => explainMachineCost(state, m)}>
        <span
          className="mc-cell mc-missing"
          data-machine-cost="missing"
          title={'De completat: ' + c.missing.join(', ')}
        >
          de completat
          <small>{c.missing.slice(0, 2).join(', ')}</small>
        </span>
      </CalcValue>
    );
  return (
    <CalcValue id="machine-cost" block explain={() => explainMachineCost(state, m)}>
      <span className="mc-cell" data-machine-cost={c.perHour.toFixed(4)}>
        <b>{u ? f2(u.value, u.value < 10 ? 3 : 2) + ' ' + u.label : f2(c.perHour) + ' lei / oră'}</b>
        <small>
          {u ? f2(c.perHour) + ' lei / oră' : 'productivitate de completat'}
          {c.amort > 0 ? ' · cu amortizare' : ''}
        </small>
      </span>
    </CalcValue>
  );
}

/** Blocul din fișa utilajului: din ce se compune costul și unde se modifică fiecare valoare. */
export function MachineCostBlock({ state, m, go }) {
  let c = machineProductionCost(state, m),
    u = unitCostParts(c.perUnit, c.unit),
    fam = (m.families || [])[0],
    own = !!(fam && state.expenseOverrides?.[fam] && Object.keys(state.expenseOverrides[fam]).length);
  return (
    <section className="machine-cost" data-machine-cost-block>
      <h3>Cost de producție (calculat)</h3>
      <dl className="mc-rows">
        <div>
          <dt>Oameni</dt>
          <dd>
            {m.operators == null ? (
              <span className="mg-missing">operatorii de completat</span>
            ) : (
              <>
                {f2(m.operators)} op. × {f2(c.personHour)} lei / oră = <b>{f2(c.people)} lei / oră</b>
              </>
            )}
            <small>salariu ÷ zile ÷ ore + bon de masă ÷ ore{own ? ' (valori proprii secției)' : ''}</small>
          </dd>
        </div>
        <div>
          <dt>Energie</dt>
          <dd>
            {m.energyKw == null ? (
              <span className="mg-missing">consumul de completat</span>
            ) : (
              <>
                {f2(m.energyKw, 1)} kW × {f2(c.kwh, 3)} lei / kWh = <b>{f2(c.energy)} lei / oră</b>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Amortizare + întreținere</dt>
          <dd>
            {c.amort > 0 ? (
              <b>{f2(c.amort)} lei / oră</b>
            ) : (
              <span className="muted">necompletată · nu intră în calcul</span>
            )}
          </dd>
        </div>
        <div className="mc-total">
          <dt>Cost pe oră</dt>
          <dd>
            <b>{c.perHour == null ? 'de completat' : f2(c.perHour) + ' lei / oră'}</b>
          </dd>
        </div>
        <div className="mc-total">
          <dt>Cost pe {c.unit === 'buc' ? '1.000 buc' : c.unit || 'unitate'}</dt>
          <dd>
            <b>{u ? f2(u.value, u.value < 10 ? 4 : 2) + ' ' + u.label : 'de completat'}</b>
            {u && (
              <small>
                {f2(c.perHour)} lei / oră ÷ {f2(m.hourlyOutput, m.hourlyOutput % 1 ? 1 : 0)} {m.outputUnit} /
                oră
              </small>
            )}
          </dd>
        </div>
      </dl>
      <p className="help-text">
        Fără cheltuielile indirecte: acestea se adaugă la produs, în formula lui. Prețul folosește
        productivitatea fiecărui reper (sau media familiei de utilaje).{' '}
        {go && (
          <>
            <button
              type="button"
              className="mg-link"
              onClick={() => focusTo(go, 'expenses', { tab: 'staff' })}
            >
              Salariu și bonuri →
            </button>{' '}
            <button
              type="button"
              className="mg-link"
              onClick={() => focusTo(go, 'expenses', { tab: 'energy' })}
            >
              Tariful energiei →
            </button>
          </>
        )}
      </p>
    </section>
  );
}

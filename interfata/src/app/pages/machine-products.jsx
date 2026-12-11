import './closures.css';
import { formatNumber } from '../lib/format';
import { CLOSURE_FAMILIES } from '../engine/closures';
import { flexStepApplies } from '../engine/flex';
import { focusTo } from '../lib/focus';

// Productivitatea nu este a utilajului, ci a perechii utilaj–reper. Aici se vede, pentru utilajul deschis,
// ce produce și cu ce productivitate; valorile se modifică din fișa fiecărui produs sau a familiei flexibile.
// 2.22.0: și produsele care folosesc utilajul prin familia lui de utilaje (media familiei), iar fiecare produs
// flexibil apare cu pasul în care folosește utilajul (traseul propriu sau al familiei). Rândul deschide produsul.

function closureRate(p, id) {
  return id === p.machineId
    ? { cycleSeconds: p.cycleSeconds, efficiency: p.efficiency }
    : p.machineRates?.[id];
}

export function MachineProducts({ state, machine: m, go }) {
  let rows = [],
    groups = Object.fromEntries(
      (state.machineGroups || []).filter((g) => (g.machineIds || []).includes(m.id)).map((g) => [g.id, g]),
    ),
    viaGroup = (gid) => (groups[gid] ? 'prin familia de utilaje „' + groups[gid].name + '” (media)' : null);
  for (let p of state.products || []) {
    if (CLOSURE_FAMILIES.includes(p.family)) {
      if (p.machineGroupId && groups[p.machineGroupId]) {
        rows.push({
          key: p.id,
          name: p.name,
          detail: viaGroup(p.machineGroupId),
          output: '—',
          used: true,
          productId: p.id,
        });
        continue;
      }
      let r = closureRate(p, m.id);
      if (!r || (r.cycleSeconds == null && p.machineId !== m.id)) continue;
      let out =
        p.cavities > 0 && r.cycleSeconds > 0
          ? ((p.cavities * 3600) / r.cycleSeconds) * (r.efficiency ?? 1)
          : null;
      rows.push({
        key: p.id,
        name: p.name,
        detail:
          (p.cavities ? formatNumber(p.cavities, 0) + ' cav. · ' : '') +
          (r.cycleSeconds != null
            ? 'ciclu ' + formatNumber(r.cycleSeconds, 2) + ' s'
            : 'ciclu de completat') +
          (r.efficiency != null && r.efficiency !== 1
            ? ' · ef. ' + formatNumber(r.efficiency * 100, 0) + '%'
            : ''),
        output: out == null ? '—' : formatNumber(out, 0) + ' buc/oră',
        used: p.machineId === m.id,
        productId: p.id,
      });
    } else if (!p.flex && p.machineGroupId && groups[p.machineGroupId]) {
      rows.push({
        key: p.id,
        name: p.name + (p.neck ? ' · ' + p.neck : ''),
        detail: viaGroup(p.machineGroupId),
        output:
          p.hourlyOutput != null
            ? formatNumber(p.hourlyOutput, 0) + ' ' + p.unit + '/oră (proprie)'
            : 'media familiei',
        used: true,
        productId: p.id,
      });
    } else if (p.machineId === m.id && !p.flex && !p.machineGroupId) {
      let out = p.hourlyOutput ?? m.hourlyOutput;
      rows.push({
        key: p.id,
        name: p.name + (p.neck ? ' · ' + p.neck : ''),
        detail:
          p.hourlyOutput != null
            ? 'productivitate proprie produsului'
            : 'productivitatea orientativă a utilajului',
        output: out == null ? '—' : formatNumber(out, 0) + ' ' + p.unit + '/oră',
        used: true,
        productId: p.id,
      });
    }
  }
  let uses = (s) => s.machineId === m.id || !!groups[s.machineGroupId],
    rate = (s) =>
      s.rate == null
        ? groups[s.machineGroupId]
          ? 'media familiei'
          : '—'
        : formatNumber(s.rate, 1) + ' ' + s.rateUnit.replace('/h', '/oră'),
    fams = state.flexSettings?.families || [];
  for (let f of fams)
    for (let s of (f.route || []).filter(uses))
      rows.push({
        key: 'f:' + f.id + ':' + s.id,
        name: 'Familia flexibilă ' + f.name,
        detail: 'pasul „' + s.name + '”' + (s.machineGroupId ? ' · ' + viaGroup(s.machineGroupId) : ''),
        output: rate(s),
        used: true,
        flexFamily: f.id,
      });
  for (let p of state.products || []) {
    if (!p.flex) continue;
    let own = !!p.flex.route?.length,
      route = own ? p.flex.route : fams.find((f) => f.id === p.flex.familyId)?.route || [],
      steps = route.filter((s) => uses(s) && flexStepApplies(s, !!p.flex.printed));
    steps.length &&
      rows.push({
        key: 'p:' + p.id,
        name: p.name,
        detail:
          steps.map((s) => '„' + s.name + '”').join(', ') +
          (own ? ' · traseu propriu' : ' · traseul familiei') +
          (steps.some((s) => s.machineGroupId) ? ' · prin familia de utilaje' : ''),
        output: steps.map(rate).join(' · '),
        used: p.active !== false,
        productId: p.id,
      });
  }
  if (!rows.length) return null;
  return (
    <section className="machine-products">
      <h3>Unde se folosește · productivitate pe produs</h3>
      <p className="help-text">
        Prețurile folosesc productivitatea fiecărui reper pe acest utilaj (sau media familiei lui de utilaje).
        Se modifică din fișa produsului sau din traseul familiei flexibile. Apasă pe un rând ca să deschizi
        produsul.
      </p>
      <table data-cards="off">
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} data-machine-use={r.productId || r.flexFamily}>
              <td>
                {go && (r.productId || r.flexFamily) ? (
                  <button
                    type="button"
                    className="row-link"
                    onClick={() =>
                      r.productId
                        ? focusTo(go, 'costs', { productId: r.productId })
                        : focusTo(go, 'flexible', { familyId: r.flexFamily })
                    }
                  >
                    <b>{r.name}</b>
                    <small>{r.detail}</small>
                  </button>
                ) : (
                  <>
                    <b>{r.name}</b>
                    <small>{r.detail}</small>
                  </>
                )}
              </td>
              <td className="num">{r.output}</td>
              <td className="num">{r.used ? 'la preț' : 'alternativă'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

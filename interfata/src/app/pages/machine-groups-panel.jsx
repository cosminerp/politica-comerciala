import * as React from 'react';
import './machine-groups.css';
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, SearchIcon, Settings2Icon, Trash2Icon } from '../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/button-dialog';
import { CheckboxField, Field, Input, foldSearchText } from '../components/ui/form-controls';
import { formatNumber } from '../lib/format';
import { randomId } from './SalesWizard';
import { usedBy, usedByTitle } from '../engine/integrity';
import { groupMembers, isInjectionMachine, machineGroup } from '../engine/machine-groups';
import { FLEX_FAMILY, flexStepApplies } from '../engine/flex';
import { flash, focusTo } from '../lib/focus';
import { groupProductionCost, unitCostParts } from '../engine/machine-cost';

// 2.22.0 · Familii de utilaje: grupuri de utilaje (extrudere, sudeze, mașini PET, injecție…) pe care produsele le
// folosesc ca medie (ofertă comercială) în locul unui utilaj anume (negociere). Aici se fac familiile, se văd mediile
// (cu câte utilaje au datele completate) și unde e folosită fiecare familie, cu legătură spre produs.

var fmt = (v, d) => (v == null ? '—' : formatNumber(v, d ?? (Math.abs(v) >= 100 || v % 1 === 0 ? 0 : 2)));
var mean = (list) => (list.length ? list.reduce((s, v) => s + v, 0) / list.length : null);
var finite = (v) => v != null && Number.isFinite(v);

/** Mediile afișate ale familiei: productivitatea pe fiecare unitate, operatorii, consumul, costul orar. */
export function groupStats(state, g) {
  let members = groupMembers(state, g),
    units = {};
  for (let m of members)
    finite(m.hourlyOutput) && m.hourlyOutput > 0 && (units[m.outputUnit || '—'] ??= []).push(m.hourlyOutput);
  let ops = members.map((m) => m.operators).filter(finite),
    kw = members.map((m) => m.energyKw).filter(finite);
  return {
    count: members.length,
    inactive: (g.machineIds || []).length - members.length,
    output: Object.entries(units).map(([u, list]) => ({ unit: u, value: mean(list), count: list.length })),
    operators: { value: mean(ops), count: ops.length },
    energy: { value: mean(kw), count: kw.length },
    hourlyCost: members.length ? mean(members.map((m) => (finite(m.hourlyCost) ? m.hourlyCost : 0))) : null,
  };
}

/**
 * 2.23.0 · Costul de producție al „utilajului mediu” al familiei: oameni + energie (+ amortizare), pe oră și pe
 * unitatea de producție (aceleași medii ca în prețul produselor).
 */
function GroupCost({ state, g, units }) {
  let list = (units.length ? units : [null]).map((u) => ({
      u,
      c: groupProductionCost(state, g, u === '—' ? null : u),
    })),
    first = list.find((x) => x.c?.perHour != null)?.c;
  if (!first) return <span className="mg-missing">de completat</span>;
  return (
    <>
      {list.map(({ u, c }) => {
        let parts = c && unitCostParts(c.perUnit, c.unit);
        return parts ? (
          <span key={u} className="mg-val" data-group-cost={u}>
            <b>
              {fmt(parts.value, parts.value < 10 ? 3 : 2)} {parts.label}
            </b>
          </span>
        ) : null;
      })}
      <span className="mg-val">
        <small>
          {fmt(first.perHour)} lei/oră{first.amort > 0 ? ' · cu amortizare' : ''}
        </small>
      </span>
    </>
  );
}

/** Unde e folosită familia: produse (PET, PE/PP, injecție), pașii familiilor flexibile, produse flexibile. */
export function groupUsage(state, id) {
  let fams = state.flexSettings?.families || [],
    rows = [];
  for (let f of fams)
    for (let st of f.route || [])
      st.machineGroupId === id &&
        rows.push({
          key: 'f:' + f.id + st.id,
          name: 'Familia flexibilă ' + f.name,
          detail: 'pasul „' + st.name + '”',
          flexFamily: f.id,
        });
  for (let p of state.products || []) {
    if (p.machineGroupId === id)
      rows.push({ key: p.id, name: p.name, detail: p.neck || '', productId: p.id });
    if (p.flex) {
      let own = !!p.flex.route?.length,
        route = own ? p.flex.route : fams.find((f) => f.id === p.flex.familyId)?.route || [],
        steps = route.filter((s) => s.machineGroupId === id && flexStepApplies(s, !!p.flex.printed));
      steps.length &&
        rows.push({
          key: 'p:' + p.id,
          name: p.name,
          detail:
            steps.map((s) => '„' + s.name + '”').join(', ') +
            (own ? ' · traseu propriu' : ' · traseul familiei'),
          productId: p.id,
        });
    }
  }
  return rows;
}

/** Utilajele potrivite unei familii noi din categorie: cele cu secții de producție (fără utilități). */
var productive = (m) => (m.families || []).length > 0 || isInjectionMachine(m);

export function MachineGroupsPanel({ state, edit, locked, go, selection = [], onClearSelection, focusId }) {
  let groups = state.machineGroups || [],
    [open, setOpen] = React.useState(null),
    [editing, setEditing] = React.useState(null),
    cats = state.machineCategories || [],
    create = (name, ids) => {
      let id = randomId();
      edit((s) => {
        (s.machineGroups ??= []).push({ id, name, machineIds: ids, active: true });
      });
      return id;
    };
  // Saltul din Produse / fișa de calcul la familie (MachinesPage primește ținta și o trimite aici).
  React.useEffect(() => {
    if (focusId?.id && groups.some((g) => g.id === focusId.id)) {
      setOpen(focusId.id);
      flash('[data-machine-group="' + focusId.id + '"]');
    }
  }, [focusId]);
  return (
    <section className="panel machine-groups" aria-label="Familii de utilaje">
      <div className="panel-title">
        <div>
          <h2>
            Familii de utilaje <span className="mg-count">{groups.length}</span>
          </h2>
          <p>
            Un produs (sau un pas din traseul flexibilelor) se calculează pe <b>media unei familii</b> (oferta
            comercială) sau pe <b>un utilaj anume</b> (negociere). Media este aritmetică, din utilajele active
            ale familiei care au valoarea completată.
          </p>
        </div>
        <div className="mg-actions">
          {selection.length > 0 && (
            <Button
              size="sm"
              disabled={locked}
              onClick={() => {
                let id = create('Familie nouă', selection);
                onClearSelection?.();
                setEditing(id);
              }}
            >
              <PlusIcon size={14} />
              Familie din selecție ({selection.length})
            </Button>
          )}
          {!groups.length && (
            <Button
              size="sm"
              variant="outline"
              disabled={locked}
              title="O familie pentru fiecare categorie de utilaje de producție (extrudere, sudeze, mașini PET, injecție…)"
              onClick={() =>
                edit((s) => {
                  s.machineGroups ??= [];
                  for (let c of cats) {
                    let ids = (s.machines || [])
                      .filter((m) => m.categoryId === c.id && productive(m))
                      .map((m) => m.id);
                    ids.length > 1 &&
                      !s.machineGroups.some((g) => g.name === c.name) &&
                      s.machineGroups.push({ id: randomId(), name: c.name, machineIds: ids, active: true });
                  }
                })
              }
            >
              Familii din categorii
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={locked}
            onClick={() => setEditing(create('Familie nouă', []))}
          >
            <PlusIcon size={14} />
            Familie nouă
          </Button>
        </div>
      </div>
      {groups.length ? (
        <table className="mg-table" data-cards="off">
          <thead>
            <tr>
              <th>Familia</th>
              <th>Productivitate medie</th>
              <th>Operatori</th>
              <th>Consum</th>
              <th>Cost producție</th>
              <th>Folosită la</th>
              <th aria-label="Acțiuni" />
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              let st = groupStats(state, g),
                use = groupUsage(state, g.id),
                isOpen = open === g.id;
              return (
                <React.Fragment key={g.id}>
                  <tr data-machine-group={g.id} className={g.active === false ? 'off' : undefined}>
                    <td data-label="Familia">
                      <button
                        type="button"
                        className="row-link"
                        onClick={() => setOpen(isOpen ? null : g.id)}
                      >
                        <b>{g.name}</b>
                        <span>
                          {st.count} {st.count === 1 ? 'utilaj activ' : 'utilaje active'}
                          {st.inactive > 0 ? ' · ' + st.inactive + ' inactive / șterse' : ''}
                          {g.active === false ? ' · familie inactivă' : ''}
                        </span>
                      </button>
                    </td>
                    <td data-label="Productivitate">
                      {st.output.length ? (
                        st.output.map((o) => (
                          <span key={o.unit} className="mg-val">
                            <b>
                              {fmt(o.value)} {o.unit}/oră
                            </b>
                            <small>
                              {o.count} din {st.count}
                            </small>
                          </span>
                        ))
                      ) : (
                        <span className="mg-missing">de completat</span>
                      )}
                    </td>
                    <td data-label="Operatori">
                      <span className="mg-val">
                        <b>{fmt(st.operators.value)}</b>
                        <small>
                          {st.operators.count} din {st.count}
                        </small>
                      </span>
                    </td>
                    <td data-label="Consum">
                      <span className="mg-val">
                        <b>{st.energy.value == null ? '—' : fmt(st.energy.value) + ' kW'}</b>
                        <small>
                          {st.energy.count} din {st.count}
                        </small>
                      </span>
                    </td>
                    <td data-label="Cost producție">
                      <GroupCost state={state} g={g} units={st.output.map((o) => o.unit)} />
                    </td>
                    <td data-label="Folosită la">
                      <button type="button" className="mg-use" onClick={() => setOpen(isOpen ? null : g.id)}>
                        {use.length} {use.length === 1 ? 'loc' : 'locuri'}
                        {isOpen ? <ChevronUpIcon size={13} /> : <ChevronDownIcon size={13} />}
                      </button>
                    </td>
                    <td className="mg-row-actions">
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={'Editează familia ' + g.name}
                        onClick={() => setEditing(g.id)}
                      >
                        <Settings2Icon size={13} />
                        Editează
                      </Button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="mg-detail">
                      <td colSpan={7}>
                        <div className="mg-members">
                          {groupMembers(state, g).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              className="mg-chip"
                              onClick={() => focusTo(go, 'machines', { machineId: m.id })}
                              title="Fișa utilajului"
                            >
                              {m.code || m.name}
                              <small>
                                {finite(m.hourlyOutput)
                                  ? fmt(m.hourlyOutput) + ' ' + (m.outputUnit || '') + '/h'
                                  : 'fără productivitate'}
                              </small>
                            </button>
                          ))}
                        </div>
                        {use.length ? (
                          <ul className="mg-uses">
                            {use.map((u) => (
                              <li key={u.key}>
                                <button
                                  type="button"
                                  className="row-link"
                                  onClick={() =>
                                    u.productId
                                      ? focusTo(go, 'costs', { productId: u.productId })
                                      : focusTo(go, 'flexible', { familyId: u.flexFamily })
                                  }
                                >
                                  <b>{u.name}</b>
                                  <span>{u.detail}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="muted mg-none">
                            Nicio utilizare încă. Alege familia în Produse (coloana „Utilaj și producție”) sau
                            la pașii traseului din Ambalaje flexibile.
                          </p>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="muted mg-none">
          Nicio familie încă. Bifează utilajele din listă și apasă „Familie din selecție”, sau creează câte o
          familie pentru fiecare categorie.
        </p>
      )}
      {editing && machineGroup(state, editing) && (
        <GroupEditor
          state={state}
          edit={edit}
          locked={locked}
          id={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function GroupEditor({ state, edit, locked, id, onClose }) {
  let g = machineGroup(state, id),
    [q, setQ] = React.useState(''),
    cats = Object.fromEntries((state.machineCategories || []).map((c) => [c.id, c.name])),
    needle = foldSearchText(q.trim()),
    machines = (state.machines || []).filter(
      (m) =>
        (g.machineIds || []).includes(m.id) ||
        !needle ||
        foldSearchText([m.name, m.code, cats[m.categoryId]].join(' ')).includes(needle),
    ),
    byCat = {};
  for (let m of machines) (byCat[cats[m.categoryId] || 'Fără categorie'] ??= []).push(m);
  let set = (fn) =>
      edit((s) => {
        let x = (s.machineGroups || []).find((y) => y.id === id);
        x && fn(x, s);
      }),
    uses = usedBy(state, 'machineGroup', id);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="mg-dialog" saveScope="edition">
        <DialogHeader>
          <DialogTitle>Familia de utilaje · {g.name}</DialogTitle>
          <DialogDescription>
            Media familiei se calculează din utilajele active bifate. Utilajele inactive rămân în familie, dar
            nu intră în medie.
          </DialogDescription>
        </DialogHeader>
        <div className="mg-form">
          <Field label="Denumirea familiei">
            <Input
              value={g.name}
              disabled={locked}
              maxLength={120}
              onChange={(e) => set((x) => (x.name = e.target.value))}
              onBlur={(e) => !e.target.value.trim() && set((x) => (x.name = 'Familie de utilaje'))}
            />
          </Field>
          <CheckboxField
            checked={g.active !== false}
            disabled={locked}
            onChange={(v) => set((x) => (x.active = v))}
          >
            Familie activă (produsele o pot folosi)
          </CheckboxField>
          <label className="mg-search">
            <SearchIcon size={14} />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Caută utilaje…"
              aria-label="Caută utilaje"
            />
          </label>
          <div className="mg-pick">
            {Object.entries(byCat).map(([cat, list]) => (
              <fieldset key={cat}>
                <legend>
                  {cat}
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      set((x) => {
                        let all = list.every((m) => x.machineIds.includes(m.id));
                        x.machineIds = all
                          ? x.machineIds.filter((mid) => !list.some((m) => m.id === mid))
                          : [...new Set([...x.machineIds, ...list.map((m) => m.id)])];
                      })
                    }
                  >
                    {list.every((m) => (g.machineIds || []).includes(m.id)) ? 'Debifează tot' : 'Bifează tot'}
                  </button>
                </legend>
                {list.map((m) => (
                  <CheckboxField
                    key={m.id}
                    disabled={locked}
                    checked={(g.machineIds || []).includes(m.id)}
                    onChange={(v) =>
                      set((x) => {
                        x.machineIds = v
                          ? [...new Set([...x.machineIds, m.id])]
                          : x.machineIds.filter((mid) => mid !== m.id);
                      })
                    }
                  >
                    {m.name}
                    {!m.active ? ' · inactiv' : ''}
                    <small className="mg-spec">
                      {[
                        finite(m.hourlyOutput)
                          ? fmt(m.hourlyOutput) + ' ' + (m.outputUnit || '') + '/oră'
                          : null,
                        finite(m.operators) ? fmt(m.operators) + ' op.' : null,
                        finite(m.energyKw) ? fmt(m.energyKw) + ' kW' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'fără date de calcul'}
                    </small>
                  </CheckboxField>
                ))}
              </fieldset>
            ))}
          </div>
          <div className="mg-dialog-actions">
            <Button
              variant="ghost"
              className="machine-delete"
              disabled={locked || uses.length > 0}
              title={usedByTitle(uses)}
              onClick={() => {
                edit((s) => (s.machineGroups = (s.machineGroups || []).filter((x) => x.id !== id)));
                onClose();
              }}
            >
              <Trash2Icon size={14} />
              Șterge familia
            </Button>
            <Button onClick={onClose}>Gata</Button>
          </div>
          {uses.length > 0 && <small className="muted">{usedByTitle(uses, 'Folosită în')}</small>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Selectul „utilaj sau familie”: valoarea „g:<id>” = familia, altfel id-ul utilajului. */
export function machineChoiceOptions(state, machines, accept, current) {
  let groups = (state.machineGroups || []).filter(
    (g) => (g.active !== false && groupMembers(state, g, accept).length > 0) || 'g:' + g.id === current,
  );
  return [
    ...groups.map((g) => {
      let n = groupMembers(state, g, accept).length;
      return {
        value: 'g:' + g.id,
        label: 'Familia ' + g.name + ' · medie ' + n + (n === 1 ? ' utilaj' : ' utilaje'),
      };
    }),
    ...machines,
  ];
}

export var FLEX_ACCEPT = (m) => (m.families || []).includes(FLEX_FAMILY);

/**
 * 2.22.0 · Legătura spre utilajul sau familia de utilaje a produsului / pasului (Costuri → Utilaje), pentru
 * trasabilitate: din produs ajungi la utilaj, iar din utilaj vezi produsele.
 */
export function MachineLink({ state, go, machineId, groupId }) {
  let g = groupId ? machineGroup(state, groupId) : null,
    m = !g && machineId ? (state.machines || []).find((x) => x.id === machineId) : null;
  if (!g && !m) return null;
  return (
    <button
      type="button"
      className="mg-link"
      data-machine-link={g ? 'g:' + g.id : m.id}
      title={g ? 'Familia de utilaje: membrii și mediile' : 'Fișa utilajului'}
      onClick={() => focusTo(go, 'machines', g ? { groupId: g.id } : { machineId: m.id })}
    >
      {g
        ? 'Familia ' + g.name + ' · ' + groupMembers(state, g).length + ' utilaje'
        : 'Fișa utilajului ' + (m.code || m.name)}
    </button>
  );
}

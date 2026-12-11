import * as React from 'react';
import { ArrowUpRightIcon, TriangleAlertIcon } from '../../icons';
import { formatNumber } from '../../lib/format';
import { focusTo } from '../../lib/focus';
import { FLEX_RATE_UNITS, flexStageLabelList, flexSettingsFor } from '../../engine/flex';
import { buildPriceSheet, errorLink } from './price-sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';

// 2.24.0 · Din ce se compune fiecare cheltuială din tabelul de prețuri (Costuri): clic pe o valoare (materie primă,
// salarii, bonuri, energie, amortizare, ambalare, indirecte) → fereastra cu calculul ei și legăturile directe spre
// căsuța unde se modifică fiecare valoare (Cheltuieli, fișa utilajului, traseul familiei, fișa produsului).
// Valorile vin din același calcul ca prețul (defalcarea motorului), deci se adună exact la valoarea din tabel.

/** Coloana comună pentru stretch, palet și taxele pe ambalaj (la flacoane, borcane, capace). */
export var PACKAGING_COLUMN = 'Stretch, palet, taxe';
/** Coloanele de ambalare (oricare ar fi familia). */
export var PACK_COLUMNS = new Set([
  'Sac / husă',
  'Tăviță standard',
  'Tăviță mini',
  'Folie termocontractibilă',
  'Cutie carton',
  'Sac',
  'Ambalare',
  'Palet și stretch',
  PACKAGING_COLUMN,
  'Stretch',
  'Palet',
  'Taxe ambalaje',
]);
var PROD_COLUMNS = [
  'Salarii',
  'Bonuri de masă',
  'Energie electrică',
  'Amortizare mașină',
  'Consumabile',
  'Pregătire comandă',
];
var FLEX_KEYS = {
  Salarii: 'salary',
  'Bonuri de masă': 'meal',
  'Energie electrică': 'energy',
  'Amortizare mașină': 'machine',
  Consumabile: 'extra',
  'Pregătire comandă': 'setup',
};
var MATERIAL_COLUMNS = ['Materie primă', 'Achiziție produs', 'Rebuturi material', 'Transport materie primă'];

// Ce cheltuială e afectată de o valoare lipsă (din mesajul calculului).
var RULES = [
  [/consumabil/, ['Consumabile']],
  [/pregătir/, ['Pregătire comandă']],
  [/ambalar|cutie|cutiei|palet|stretch|taxa de ambalare|tăviț|husă|\bsac\b|într-o cutie/, 'pack'],
  [/salari/, ['Salarii']],
  [/bonuri/, ['Bonuri de masă']],
  [/zilele|orele/, ['Salarii', 'Bonuri de masă']],
  [/operator/, ['Salarii', 'Bonuri de masă']],
  [/energ|consum/, ['Energie electrică']],
  [/amortiz|costul orar/, ['Amortizare mașină']],
  [/productivit|producți|cavit|ciclu|eficien/, 'prod'],
  [/indirecte de producție/, ['Indirecte de producție']],
  [/indirecte generale|profit/, ['Indirecte generale', 'Profit în formula de bază']],
  [/rebut/, ['Rebuturi material']],
  [/matriț|lotul/, ['Amortizare matriță', 'Schimbare matriță']],
  [/materi|rețet|amestec|€\/kg|gramaj|preform|furnizor|achiziți|culee/, MATERIAL_COLUMNS],
];

/** Coloanele afectate de fiecare valoare lipsă: { cols: Map<coloană, etichete[]>, other: etichete[] }. */
export function missingColumns(labels, columns) {
  let cols = new Map(),
    other = [];
  for (let label of labels || []) {
    let m = String(label).toLowerCase(),
      hit = RULES.find(([rx]) => rx.test(m)),
      want = !hit
        ? []
        : hit[1] === 'pack'
          ? columns.filter((c) => PACK_COLUMNS.has(c))
          : hit[1] === 'prod'
            ? columns.filter((c) => PROD_COLUMNS.includes(c))
            : hit[1].filter((c) => columns.includes(c));
    if (!want.length) other.push(label);
    for (let c of want) cols.set(c, [...(cols.get(c) || []), label]);
  }
  return { cols, other };
}

var n2 = (v, d = 2) => (v == null || !Number.isFinite(v) ? '—' : formatNumber(v, d));
var nAuto = (v) =>
  v == null || !Number.isFinite(v) ? '—' : formatNumber(v, Math.abs(v) >= 100 || v % 1 === 0 ? 0 : 1);

function costConfig(state, p) {
  return { ...(state.config || {}), ...(state.expenseOverrides?.[p.family] || {}) };
}

var MACHINE_FIELD = {
  operators: 'operatorii',
  energyKw: 'consumul',
  hourlyCost: 'amortizarea + întreținerea',
  hourlyOutput: 'producția bună pe oră',
};
var machineLink = (id, field, name) =>
  id && {
    label: (name ? 'Utilajul ' + name : 'Fișa utilajului') + (field ? ' · ' + MACHINE_FIELD[field] : ''),
    page: 'machines',
    target: { machineId: id, field },
  };
var groupLink = (id, name) =>
  id && {
    label: 'Familia de utilaje' + (name ? ' ' + name : '') + ' (media utilajelor)',
    page: 'machines',
    target: { groupId: id },
  };
/** Utilajele active ale familiei: fiecare cu legătura spre câmpul lui (media se modifică la fiecare utilaj). */
function memberLinks(state, gid, field) {
  let g = (state.machineGroups || []).find((x) => x.id === gid);
  return (g?.machineIds || [])
    .map((id) => (state.machines || []).find((m) => m.id === id && m.active !== false))
    .filter(Boolean)
    .slice(0, 6)
    .map((m) => machineLink(m.id, field, m.code || m.name));
}
var expensesLink = (tab, cost, family, label) => ({ label, page: 'expenses', target: { tab, cost, family } });
var productLink = (p, label = 'Fișa produsului') => ({ label, page: 'costs', target: { productId: p.id } });

/** Pașii traseului flexibil pentru o coloană de producție: valoarea pe fiecare pas, calculul și sursele. */
function flexStageRows(state, p, r, col) {
  let key = FLEX_KEYS[col],
    stages = r.flexStages || [],
    labels = flexStageLabelList(stages),
    c = costConfig(state, p),
    route = p.flex?.route?.length
      ? productLink(p, 'Traseul produsului')
      : { label: 'Traseul familiei', page: 'flexible', target: { familyId: p.flex?.familyId } },
    rows = [];
  stages.forEach((st, k) => {
    let d = r.breakdown?.[labels[k]],
      f = st.cost ? (d ?? st.cost) / st.cost : 0,
      v = (st[key] || 0) * f,
      s = st.step || {},
      perKg = ' ÷ ' + nAuto(st.kgHour) + ' kg/oră × ' + n2(st.input, 3) + ' kg intrat',
      src = (own, field) =>
        own
          ? 'pe pas'
          : s.groupId
            ? 'media familiei ' + s.groupName
            : s.machineId
              ? 'utilajul ' + s.machineName
              : '—',
      srcLink = (own, field) =>
        own
          ? [route]
          : s.groupId
            ? [groupLink(s.groupId, s.groupName), ...(field ? memberLinks(state, s.groupId, field) : [])]
            : [machineLink(s.machineId, field, s.machineName)],
      detail = '',
      links = [];
    if (key === 'salary') {
      detail =
        n2(s.operators) +
        ' operatori (' +
        src(s.own?.operators) +
        ') × ' +
        n2(c.salary, 0) +
        ' lei ÷ ' +
        n2(c.days, 0) +
        ' zile ÷ ' +
        n2(c.hours, 0) +
        ' ore' +
        perKg;
      links = [
        expensesLink('staff', 'salary', p.family, 'Salariul (Cheltuieli · Personal)'),
        ...srcLink(s.own?.operators, 'operators'),
      ];
    } else if (key === 'meal') {
      detail =
        n2(s.operators) + ' operatori × ' + n2(c.meal, 2) + ' lei bon ÷ ' + n2(c.hours, 0) + ' ore' + perKg;
      links = [
        expensesLink('staff', 'meal', p.family, 'Bonul de masă (Cheltuieli · Personal)'),
        ...srcLink(s.own?.operators, 'operators'),
      ];
    } else if (key === 'energy') {
      detail =
        n2(s.energyKw, 1) +
        ' kW (' +
        src(s.own?.energyKw) +
        ') × ' +
        n2(c.electricity, 3) +
        ' lei/kWh' +
        perKg;
      links = [
        expensesLink('energy', 'electricity', p.family, 'Tariful energiei (Cheltuieli · Energie)'),
        ...srcLink(s.own?.energyKw, 'energyKw'),
      ];
    } else if (key === 'machine') {
      detail =
        s.hourlyCost > 0
          ? n2(s.hourlyCost) + ' lei/oră (' + src(s.own?.hourlyCost) + ')' + perKg
          : 'amortizare + întreținere necompletată (' + src(s.own?.hourlyCost) + ') · nu intră în calcul';
      links = srcLink(s.own?.hourlyCost, 'hourlyCost');
    } else if (key === 'extra') {
      detail = n2(s.extraLeiKg, 3) + ' lei/kg × ' + n2(st.input, 3) + ' kg intrat';
      links = [route];
    } else if (key === 'setup') {
      detail = n2(s.setupLei, 2) + ' lei ÷ ' + nAuto(s.kgOrder) + ' kg comandă';
      links = [route];
    }
    links.push(...srcLink(s.own?.rate, null));
    rows.push({
      label: 'Pas · ' + st.label,
      value: v,
      detail:
        detail +
        ' · productivitate ' +
        nAuto(s.rate) +
        ' ' +
        (FLEX_RATE_UNITS.find((x) => x.value === s.rateUnit)?.label || s.rateUnit || '') +
        ' (' +
        src(s.own?.rate) +
        ')',
      links: dedupe(links),
    });
  });
  return rows;
}

function dedupe(links) {
  let seen = new Set();
  return links.filter((l) => {
    if (!l) return false;
    // aceeași pagină și același element (cu sau fără câmpul focalizat) = o singură legătură, prima
    let k = l.page + JSON.stringify({ ...l.target, field: undefined });
    return seen.has(k) ? false : (seen.add(k), true);
  });
}

/**
 * Fereastra unei cheltuieli: { title, rows: [{ label, value, detail, links }], missing: [{ label, link }], note }.
 * `col` = coloana din tabel; „__total” = prețul de fabrică (ce lipsește, pe scurt).
 */
export function costCellInfo(state, p, cost, col) {
  let ctx = {
      county: state.counties?.[0]?.id || '',
      segment: 'distributor',
      delivery: 'exw',
      quantity: 1e3,
      ...(cost.mode ? { packaging: cost.mode } : {}),
    },
    sheet = buildPriceSheet(state, p, ctx),
    lines = sheet.sections.flatMap((s) => s.lines.map((l) => ({ ...l, section: s.id }))),
    find = (pred) => lines.filter(pred),
    rows = [],
    note = null,
    flex = !!flexSettingsFor(state, p),
    mid = p.machineId,
    gid = p.machineGroupId;
  if (sheet.priceFrom)
    note =
      'Reperul își ia prețul pe kg din produsul la kilogram „' +
      sheet.priceFrom.name +
      '”: calculul de mai jos este al acestuia (pe kg).';
  let missingLabels = cost.partial?.missing || [],
    missing = [];
  if (col === '__total') {
    missing = missingLabels.map((label) => ({
      label,
      link: errorLink(state, p, 'Completează ' + label + '.'),
    }));
    !cost.partial &&
      cost.price?.error &&
      missing.push({ label: cost.price.error, link: errorLink(state, p, cost.price.error) });
  } else {
    let mc = missingColumns(missingLabels, [col]);
    missing = (mc.cols.get(col) || []).map((label) => ({
      label,
      link: errorLink(state, p, 'Completează ' + label + '.'),
    }));
  }
  if (sheet.error && !sheet.partial)
    return { title: col === '__total' ? 'Preț de fabrică' : col, rows, missing, note, sheet };

  if (col === '__total') {
    for (let s of sheet.sections.filter((x) => x.id !== 'client'))
      rows.push({
        label: s.title,
        value: s.lines.reduce((a, l) => a + (l.value || 0), 0),
        detail: s.lines
          .filter((l) => l.value != null)
          .map((l) => l.label)
          .join(', '),
        links: [],
      });
  } else if (MATERIAL_COLUMNS.includes(col)) {
    let want =
      col === 'Rebuturi material'
        ? (l) => l.label.startsWith('Rebuturi')
        : col === 'Transport materie primă'
          ? (l) => l.label.startsWith('Transport')
          : (l) => ['Materie primă', 'Achiziție produs'].includes(l.label);
    rows.push(...find((l) => l.section === 'material' && want(l)));
  } else if (FLEX_KEYS[col] && flex && sheet.r?.flexStages?.length) {
    rows.push(
      ...flexStageRows(
        sheet.state,
        sheet.priceFrom ? sheet.state.products.find((x) => x.id === sheet.priceFrom.id) || p : p,
        sheet.r,
        col,
      ),
    );
  } else if (
    PROD_COLUMNS.includes(col) ||
    ['Amortizare matriță', 'Schimbare matriță', 'Operații suplimentare'].includes(col)
  ) {
    let main = find((l) => l.section === 'production' && l.label === col),
      context = find((l) => l.label === 'Utilaj și productivitate');
    if (main.length) rows.push(...main);
    else if (col === 'Amortizare mașină')
      rows.push({
        label: 'Amortizare + întreținere',
        value: 0,
        detail:
          'necompletată la ' +
          (gid ? 'utilajele familiei' : 'utilaj') +
          ' · nu intră în calcul. Se completează opțional, în lei pe oră de funcționare, în fișa utilajului.',
        links: [],
      });
    else
      rows.push({
        label: col,
        value: 0,
        detail: 'nu se aplică la acest produs (valoare 0)',
        links: [],
      });
    let field = {
      Salarii: 'operators',
      'Bonuri de masă': 'operators',
      'Energie electrică': 'energyKw',
      'Amortizare mașină': 'hourlyCost',
    }[col];
    rows.push(
      ...context.map((l) => ({
        ...l,
        label: 'Utilaj și productivitate',
        value: null,
        links: dedupe([
          ...(gid
            ? [groupLink(gid), ...(field ? memberLinks(state, gid, field) : [])]
            : [machineLink(mid, field)]),
          ...l.links,
        ]),
      })),
    );
    if (!context.length && (mid || gid))
      rows.push({
        label: 'Utilajul',
        value: null,
        detail: '',
        links: dedupe([
          ...(gid
            ? [groupLink(gid), ...(field ? memberLinks(state, gid, field) : [])]
            : [machineLink(mid, field)]),
          productLink(p),
        ]),
      });
  } else if (PACK_COLUMNS.has(col)) {
    let pack = find((l) => l.section === 'packaging' && l.label !== 'Capac borcan'),
      hit = (l) =>
        col === PACKAGING_COLUMN
          ? ['Stretch', 'Palet', 'Taxe ambalaje'].includes(l.label)
          : col === 'Ambalare'
            ? true
            : l.label === col;
    // detaliul și legăturile stau la primul rând al ambalării: se arată tot blocul, cu rândul coloanei marcat
    rows.push(...pack.map((l) => ({ ...l, hit: hit(l) })));
    !pack.length &&
      rows.push({
        label: 'Ambalarea',
        value: 0,
        detail: 'de completat',
        links: [errorLink(state, p, 'Completează ambalarea.')],
      });
  } else if (col === 'Capac borcan') {
    rows.push(...find((l) => l.label === 'Capac borcan'));
  } else if (col === 'Indirecte de producție') {
    rows.push(...find((l) => l.label === 'Indirecte de producție'));
  } else {
    rows.push(...find((l) => l.label === col));
    ['Indirecte generale', 'Profit în formula de bază'].includes(col) &&
      rows.push(...find((l) => l.label === 'Formula de calcul').map((l) => ({ ...l, value: null })));
  }
  if (!rows.length)
    rows.push({ label: col, value: 0, detail: 'nu se aplică la acest produs (valoare 0)', links: [] });
  return { title: col === '__total' ? 'Preț de fabrică' : col, rows, missing, note, sheet };
}

/** Fereastra „din ce se compune” a unei cheltuieli, cu legăturile spre căsuțele de modificat. */
export function CostCellDialog({ state, cell, go, onOpen, onClose }) {
  let { p, cost, col, value, title } = cell,
    info = React.useMemo(() => costCellInfo(state, p, cost, col), [state, p, cost, col]),
    digits = cost.digits ?? 4,
    open = (l) => {
      onClose();
      l.page === 'costs' && l.target?.productId === p.id && onOpen ? onOpen() : focusTo(go, l.page, l.target);
    };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin-dialog cost-cell-dialog" saveScope="edition" autoPrimary={false}>
        <div data-cost-dialog={col}>
          <DialogHeader>
            <DialogTitle>{title || info.title}</DialogTitle>
            <DialogDescription>
              {p.name} · lei / {p.unit} · din ce se compune și de unde se modifică
            </DialogDescription>
          </DialogHeader>
          <div
            className={
              'cc-value' + ((col === '__total' && cost.partial) || info.missing.length ? ' partial' : '')
            }
          >
            {value != null && Number.isFinite(value) ? (
              <>
                <b>
                  {cost.partial && col === '__total' ? '≈ ' : ''}
                  {formatNumber(value, digits)}
                </b>{' '}
                lei / {p.unit}
              </>
            ) : (
              <b>de completat</b>
            )}
          </div>
          {info.missing.length > 0 && (
            <div className="cc-missing" data-cc-missing>
              <TriangleAlertIcon size={16} />
              <div>
                <b>Lipsește</b>
                {info.missing.map((m) => (
                  <p key={m.label}>
                    <span>{/^completează/i.test(m.label) ? m.label : 'Completează ' + m.label + '.'}</span>
                    {m.link && (
                      <button
                        type="button"
                        className="cc-link primary"
                        data-cc-fix
                        onClick={() => open(m.link)}
                      >
                        {m.link.label} <ArrowUpRightIcon size={12} />
                      </button>
                    )}
                  </p>
                ))}
              </div>
            </div>
          )}
          {info.note && <p className="cc-note">{info.note}</p>}
          <ul className="cc-rows">
            {info.rows.map((r, i) => (
              <li key={i} className={r.hit ? 'hit' : ''} data-cc-row={r.label}>
                <div className="cc-row-head">
                  <span>{r.label}</span>
                  {r.value != null && <b>{n2(r.value, 4)}</b>}
                </div>
                {r.detail && <small>{r.detail}</small>}
                {r.links?.length > 0 && (
                  <div className="cc-links">
                    {r.links.map((l, k) => (
                      <button
                        key={k}
                        type="button"
                        className="cc-link"
                        data-cc-link={l.page}
                        onClick={() => open(l)}
                      >
                        {l.label} <ArrowUpRightIcon size={12} />
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="help-text">
            Legătura te duce direct la căsuța valorii. Prețul se recalculează pe loc; „Salvează” (sus)
            păstrează modificarea în ediție.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

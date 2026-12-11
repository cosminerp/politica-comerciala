import * as React from 'react';
import { toast } from 'sonner';
import { ArrowRightIcon, FactoryIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from '../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/button-dialog';
import { formatNumber, plural } from '../lib/format';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import {
  CheckboxField,
  Field,
  Input,
  NumberInput,
  SelectField,
  Textarea,
  UnitNumberInput,
  familyOptions,
} from '../components/ui/form-controls';
import { randomId } from './SalesWizard';
import { MachineProducts } from './machine-products';
import { MachineGroupsPanel } from './machine-groups-panel';
import { MachineCostBlock, MachineCostCell } from './machine-cost-ui';
import { MACHINE_KINDS, hasMolds, isUtility, machineKind } from '../engine/machine-cost';
import { MultiSelectFilter, NativeSelect } from '../components/ui/form-controls';

/** 2.18.0: câte produse folosesc utilajul — direct (PET, PE/PP, injecție) și prin traseul flexibilelor. */
export function machineUse(state, id) {
  let fams = Object.fromEntries((state.flexSettings?.families || []).map((f) => [f.id, f])),
    direct = 0,
    flex = 0;
  // 2.22.0: și prin familiile de utilaje din care face parte utilajul.
  let groups = new Set(
    (state.machineGroups || []).filter((g) => (g.machineIds || []).includes(id)).map((g) => g.id),
  );
  for (let p of state.products || []) {
    if (p.flex) {
      let route = p.flex.route?.length ? p.flex.route : fams[p.flex.familyId]?.route || [];
      route.some((st) => st.machineId === id || groups.has(st.machineGroupId)) && flex++;
    } else if (p.machineGroupId ? groups.has(p.machineGroupId) : p.machineId === id) direct++;
  }
  return { direct, flex, total: direct + flex };
}
import { usedBy, usedByTitle } from '../engine/integrity';
import { flashLabel, useFocus } from '../lib/focus';

var MACHINE_FIELD_LABELS = {
  hourlyCost: 'Amortizare + întreținere',
  operators: 'Operatori alocați',
  energyKw: 'Consum mediu de lucru',
  hourlyOutput: 'Producție bună / oră',
};

export function validateMachineCategoryName(e, t, n) {
  let r = t.trim();
  if (!r || r.length > 250) throw Error('Completează denumirea categoriei (maximum 250 caractere).');
  if (
    e.machineCategories?.some(
      (e) => e.id !== n && e.name.toLocaleLowerCase('ro') === r.toLocaleLowerCase('ro'),
    )
  )
    throw Error('Există deja o categorie cu această denumire.');
  return r;
}
export function addMachineCategory(e, t, n) {
  if (((e.machineCategories ??= []), e.machineCategories.length >= 100))
    throw Error('Poți avea cel mult 100 de categorii.');
  if (e.machineCategories.some((e) => e.id === t)) throw Error('Categoria există deja.');
  e.machineCategories.push({
    id: t,
    name: validateMachineCategoryName(e, n),
  });
}
export function renameMachineCategory(e, t, n) {
  let r = e.machineCategories?.find((e) => e.id === t);
  if (!r) throw Error('Categorie inexistentă.');
  r.name = validateMachineCategoryName(e, n, t);
}
export function assignMachinesToCategory(e, t, n) {
  if (n && !e.machineCategories?.some((e) => e.id === n)) throw Error('Categorie inexistentă.');
  for (let r of e.machines || []) t.includes(r.id) && (r.categoryId = n);
}
export function deleteMachineCategory(e, t, n = null) {
  if (n === t) throw Error('Alege o altă categorie.');
  (assignMachinesToCategory(
    e,
    (e.machines || []).filter((e) => e.categoryId === t).map((e) => e.id),
    n,
  ),
    (e.machineCategories = e.machineCategories?.filter((e) => e.id !== t)));
}
export function MachineCategoriesDialog({ state: e, edit: t, locked: n, open: r, onClose: i }) {
  let [a, o] = React.useState(null),
    [s, c] = React.useState(''),
    [l, u] = React.useState(null),
    [d, f] = React.useState('none'),
    p = e.machineCategories || [],
    m = p.find((e) => e.id === l);
  function h() {
    try {
      let n = a === 'new' ? randomId() : a,
        r = (e) => (a === 'new' ? addMachineCategory(e, n, s) : renameMachineCategory(e, n, s));
      (r(structuredClone(e)), t(r), o(null), c(''));
    } catch (e) {
      toast.error(e.message);
    }
  }
  return (
    <>
      <Dialog
        open={r}
        onOpenChange={(e) => {
          e || (o(null), i());
        }}
      >
        <DialogContent className="admin-dialog" saveScope="edition">
          <DialogHeader>
            <DialogTitle>Categorii de utilaje</DialogTitle>
            <DialogDescription>
              Organizează utilajele. Mutarea sau ștergerea unei categorii păstrează utilajele și alocările lor
              de producție.
            </DialogDescription>
          </DialogHeader>
          <div className="machine-category-list">
            {p.map((t) => (
              <div key={t.id} className="machine-category-row">
                <div>
                  <b>{t.name}</b>
                  <small>
                    {plural(
                      e.machines?.filter((e) => e.categoryId === t.id).length || 0,
                      'utilaj',
                      'utilaje',
                    )}
                  </small>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={n}
                  aria-label={'Redenumește ' + t.name}
                  onClick={() => {
                    (o(t.id), c(t.name));
                  }}
                >
                  <PencilIcon size={15} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={n}
                  aria-label={'Șterge categoria ' + t.name}
                  onClick={() => {
                    (u(t.id), f('none'));
                  }}
                >
                  <Trash2Icon size={15} />
                </Button>
              </div>
            ))}
          </div>
          {a ? (
            <form
              className="category-name-form"
              onSubmit={(e) => {
                (e.preventDefault(), n || h());
              }}
            >
              <Field label={a === 'new' ? 'Denumirea categoriei noi' : 'Denumirea categoriei'}>
                <Input
                  autoFocus={true}
                  required={true}
                  maxLength={250}
                  value={s}
                  onChange={(e) => c(e.target.value)}
                />
              </Field>
              <Button type="submit" disabled={n || !s.trim()}>
                Salvează categoria
              </Button>
              <Button type="button" variant="ghost" onClick={() => o(null)}>
                Renunță
              </Button>
            </form>
          ) : (
            <Button
              disabled={n}
              variant="outline"
              onClick={() => {
                (o('new'), c(''));
              }}
            >
              <PlusIcon size={15} />
              Adaugă categorie
            </Button>
          )}
          <Button onClick={i}>Gata</Button>
        </DialogContent>
      </Dialog>
      <Dialog open={!!m} onOpenChange={(e) => !e && u(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ștergi categoria „{m?.name}”?</DialogTitle>
            <DialogDescription>
              Utilajele rămân în platformă. Alege unde le mutăm; produsele și regulile de fabricație se
              păstrează.
            </DialogDescription>
          </DialogHeader>
          <Field label="Mută utilajele în">
            <SelectField
              label="Destinație utilaje"
              value={d}
              onChange={f}
              options={[
                {
                  value: 'none',
                  label: 'Fără categorie',
                },
                ...p
                  .filter((e) => e.id !== l)
                  .map((e) => ({
                    value: e.id,
                    label: e.name,
                  })),
              ]}
            />
          </Field>
          <div className="row-actions">
            <Button variant="outline" onClick={() => u(null)}>
              Renunță
            </Button>
            <Button
              variant="destructive"
              disabled={n}
              onClick={() => {
                m &&
                  (t((e) => deleteMachineCategory(e, m.id, d === 'none' ? null : d)),
                  a === m.id && o(null),
                  u(null));
              }}
            >
              Șterge categoria
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
export var machineProcessLabels = {
  'pet-auto': 'Suflare PET automată',
  'pet-semi': 'Suflare PET semiautomată',
  'extrusion-blow': 'Extrudare-suflare PE / PP',
  injection: 'Injecție',
  'film-extrusion': 'Extrudare folie',
  'bag-making': 'Sudare și rolare',
  sleeve: 'Etichetare sleeve',
  utilities: 'Utilități',
  other: 'Alte utilaje / grupe',
};
export function deleteMachine(e, t) {
  for (let g of e.machineGroups || []) g.machineIds = g.machineIds.filter((id) => id !== t);
  ((e.machines = (e.machines || []).filter((e) => e.id !== t)),
    (e.productionRules = e.productionRules?.filter((e) => e.machineId !== t)));
  for (let n of e.products) n.machineId === t && ((n.machineId = null), (n.reviewed = false));
}
export function averageMachinePower(e) {
  let t = (t) => {
    let n = e.map((e) => e[t]).filter((e) => e != null && Number.isFinite(e));
    return {
      value: n.length ? n.reduce((e, t) => e + t, 0) / n.length : null,
      count: n.length,
    };
  };
  return {
    count: e.length,
    energy: t('energyKw'),
    installed: t('installedKw'),
  };
}
export function MachinesPage({ state: e, edit: t, locked: n, go: r }) {
  let [i, a] = React.useState(false),
    [o, s] = React.useState(null),
    [c, l] = React.useState(null),
    [u, d] = React.useState('all'),
    [f, p] = React.useState(''),
    [m, h] = React.useState([]),
    g = (e) =>
      e
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
    v = e.machineCategories || [],
    y = [
      {
        value: 'none',
        label: 'Fără categorie',
      },
      ...v.map((e) => ({
        value: e.id,
        label: e.name,
      })),
    ],
    b = u === 'all' || u === 'none' || v.some((e) => e.id === u) ? u : 'all',
    x = e.machines || [],
    S = x.filter(
      (e) =>
        (b === 'all' || (e.categoryId || 'none') === b) &&
        g(
          [e.name, e.code, e.model, e.manufacturer, e.serialNumber, e.section, e.capabilities].join(' '),
        ).includes(g(f)),
    ),
    C = x.filter((e) => m.includes(e.id)),
    w = averageMachinePower(C),
    T = x.find((e) => e.id === o),
    E = x.find((e) => e.id === c),
    machineUses = c ? usedBy(e, 'machine', c) : [],
    O = (e, n) =>
      t((t) => {
        let r = t.machines.find((e) => e.id === o);
        r[e] = n;
        for (let e of t.products) e.machineId === o && (e.reviewed = false);
      });
  // 2.19.0 · Salt din fișa de calcul a produsului: se deschide fișa utilajului.
  let [focusGroup, setFocusGroup] = React.useState(null);
  useFocus('machines', (t) => {
    t.machineId && x.some((m) => m.id === t.machineId) && (d('all'), p(''), s(t.machineId));
    // 2.24.0: din „din ce se compune” (Costuri): direct în căsuța valorii (amortizare, operatori, consum, producție).
    t.machineId && t.field && MACHINE_FIELD_LABELS[t.field] && flashLabel(MACHINE_FIELD_LABELS[t.field]);
    // 2.22.0: saltul la o familie de utilaje (din Produse sau din fișa de calcul).
    t.groupId && setFocusGroup({ id: t.groupId, at: Date.now() });
  });
  function ee(e, n, r) {
    t((t) => {
      t.machines.find((t) => t.id === e)[n] = r;
      for (let n of t.products) n.machineId === e && (n.reviewed = false);
    });
  }
  function te() {
    let e = randomId();
    (t((t) => {
      ((t.machines ??= []),
        t.machines.push({
          id: e,
          name: 'Utilaj nou',
          families: [],
          energyKw: null,
          operators: null,
          hourlyOutput: null,
          outputUnit: 'buc',
          active: true,
          note: '',
          process: 'other',
          categoryId: ['all', 'none'].includes(b) ? null : b,
        }));
    }),
      s(e));
  }
  return (
    <>
      <p className="subtle-note">
        Consumul, operatorii și producția bună pe oră dau costul de producție al fiecărui utilaj (oameni +
        energie + amortizare, dacă e completată). Produsele folosesc un utilaj anume sau media unei familii de
        utilaje.
      </p>
      <div className="machine-overview">
        <span>
          <FactoryIcon size={18} />
          <b>{x.length}</b>
          {x.length === 1 ? ' utilaj sau linie' : ' utilaje și linii'}
        </span>
        <span>
          {x.filter((e) => e.active).length}
          {' active'}
        </span>
        <span>
          {x.filter((e) => !e.active).length}
          {' inactive'}
        </span>
        <span>
          {x.filter((e) => e.energyKw != null).length}
          {' cu consum completat'}
        </span>
        <Button variant="outline" size="sm" onClick={() => r?.('costs')}>
          Alocă produsele
          <ArrowRightIcon size={15} />
        </Button>
      </div>
      <div className="machine-filters">
        <div className="machine-search">
          <SearchIcon size={16} />
          <Input
            aria-label="Caută utilaje"
            placeholder="Cod, utilaj, model, producător…"
            value={f}
            onChange={(e) => {
              (p(e.target.value), h([]));
            }}
          />
        </div>
        <SelectField
          label="Categoria utilajelor"
          value={b}
          onChange={(e) => {
            (d(e), h([]));
          }}
          options={[
            {
              value: 'all',
              label: 'Toate categoriile',
            },
            ...y,
          ]}
        />
        <Button variant="outline" onClick={() => a(true)}>
          Categorii
        </Button>
        <Button disabled={n} onClick={te}>
          <PlusIcon size={16} />
          Adaugă utilaj
        </Button>
      </div>
      <div className="machine-help">
        Consumul necompletat a preluat puterea instalată; îl poți corecta oricând. Bifează utilajele pentru
        medie sau pentru a le muta împreună într-o categorie.
      </div>
      {C.length > 0 && (
        <section className="machine-averages" aria-label="Mediile utilajelor selectate">
          <div>
            <span>Selecție</span>
            <strong>{plural(C.length, 'utilaj', 'utilaje')}</strong>
            <small>Media aritmetică, fără ponderare</small>
          </div>
          <div>
            <span>Consum mediu al selecției</span>
            <strong>
              {w.energy.value == null ? 'De completat' : formatNumber(w.energy.value, 2) + ' kW'}
            </strong>
            <small>
              {w.energy.count}
              {' din '}
              {C.length}
              {' valori completate'}
              {w.energy.count < C.length ? ' · medie parțială' : ''}
            </small>
          </div>
          <div>
            <span>Putere instalată medie</span>
            <strong>{w.installed.value == null ? '—' : formatNumber(w.installed.value, 2) + ' kW'}</strong>
            <small>
              {w.installed.count}
              {' din '}
              {C.length}
              {' valori completate'}
            </small>
          </div>
          <SelectField
            label="Mută utilajele selectate"
            disabled={n}
            value="choose"
            onChange={(e) => {
              e !== 'choose' && t((t) => assignMachinesToCategory(t, m, e === 'none' ? null : e));
            }}
            options={[
              {
                value: 'choose',
                label: 'Mută selecția în…',
              },
              ...y,
            ]}
          />
          <Button variant="ghost" size="sm" onClick={() => h([])}>
            Deselectează
          </Button>
          <p>
            1 kW mediu = 1 kWh într-o oră. Mediile sunt informative; prețurile folosesc consumul utilajului
            alocat.
          </p>
        </section>
      )}
      <MachineGroupsPanel
        state={e}
        edit={t}
        locked={n}
        go={r}
        selection={m}
        onClearSelection={() => h([])}
        focusId={focusGroup}
      />
      <section className="panel">
        <Table className="stable-table inventory-table">
          <TableHeader>
            <TableRow>
              <TableHead>
                <Checkbox
                  aria-label="Selectează utilajele afișate"
                  checked={S.length > 0 && S.every((e) => m.includes(e.id))}
                  onCheckedChange={(e) => h(e === true ? S.map((e) => e.id) : [])}
                />
              </TableHead>
              <TableHead>Utilaj / model</TableHead>
              <TableHead>Consum mediu</TableHead>
              <TableHead>Operatori</TableHead>
              <TableHead>Producție bună</TableHead>
              <TableHead>Cost producție</TableHead>
              <TableHead>Alocare producție</TableHead>
              <TableHead>Acțiuni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {S.map((r) => {
              let i = machineUse(e, r.id);
              (e.productionRules || []).filter((e) => e.machineId === r.id);
              let a = r.categoryId || 'none';
              return (
                <TableRow key={r.id} data-machine-id={r.id} data-selected={m.includes(r.id)}>
                  <TableCell>
                    <Checkbox
                      aria-label={'Selectează ' + (r.code || r.name)}
                      checked={m.includes(r.id)}
                      onCheckedChange={(e) =>
                        h((t) => (e === true ? [...t, r.id] : t.filter((e) => e !== r.id)))
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <button className="row-link" onClick={() => s(r.id)}>
                      <b>{r.name}</b>
                      <span>
                        {[r.manufacturer, r.model].filter(Boolean).join(' · ') ||
                          machineProcessLabels[r.process || 'other']}
                      </span>
                    </button>
                    <SelectField
                      label={'Categoria ' + (r.code || r.name)}
                      disabled={n}
                      value={a}
                      onChange={(e) => t((t) => assignMachinesToCategory(t, [r.id], e === 'none' ? null : e))}
                      options={y}
                    />
                    {!r.active && <span className="chip">Inactiv</span>}
                    {!!r.warnings?.length && (
                      <small className="machine-warning">Date de verificat în detalii</small>
                    )}
                  </TableCell>
                  <TableCell>
                    <UnitNumberInput
                      unit="kW"
                      placeholder="—"
                      label={'Consum ' + (r.code || r.name)}
                      disabled={n}
                      value={r.energyKw}
                      onChange={(e) => ee(r.id, 'energyKw', e)}
                    />
                    {r.installedKw != null && (
                      <small className="cell-small">
                        instalat {formatNumber(r.installedKw, r.installedKw % 1 ? 1 : 0)} kW
                      </small>
                    )}
                  </TableCell>
                  <TableCell>
                    <UnitNumberInput
                      unit="pers."
                      placeholder="—"
                      label={'Operatori ' + (r.code || r.name)}
                      disabled={n}
                      value={r.operators}
                      onChange={(e) => ee(r.id, 'operators', e)}
                    />
                  </TableCell>
                  <TableCell>
                    <UnitNumberInput
                      unit={(r.outputUnit || 'UM') + ' / oră'}
                      placeholder="—"
                      label={'Producție pe oră ' + (r.code || r.name)}
                      disabled={n || !r.outputUnit}
                      value={r.hourlyOutput}
                      onChange={(e) => ee(r.id, 'hourlyOutput', e)}
                    />
                    {!r.outputUnit && (
                      <NativeSelect
                        label={'Unitatea producției ' + (r.code || r.name)}
                        disabled={n}
                        value=""
                        options={[
                          { value: '', label: 'Alege unitatea' },
                          ...['buc', 'kg', 'rolă', 'set'].map((u) => ({ value: u, label: u + ' / oră' })),
                        ]}
                        onChange={(v) => v && ee(r.id, 'outputUnit', v)}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {isUtility(r) ? (
                      <small className="cell-small">utilitate · fără producție</small>
                    ) : (
                      <MachineCostCell state={e} m={r} />
                    )}
                  </TableCell>
                  <TableCell>
                    <b>
                      {i.total}
                      {i.total === 1 ? ' produs alocat' : ' produse alocate'}
                    </b>
                    <MultiSelectFilter
                      label="Secții"
                      values={r.families || []}
                      emptyLabel="Niciuna"
                      names
                      options={familyOptions}
                      onChange={(v) => !n && ee(r.id, 'families', v)}
                    />
                    {i.flex > 0 && (
                      <small className="cell-small">
                        {i.flex} {i.flex === 1 ? 'flexibil' : 'flexibile'} prin traseu
                      </small>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="machine-actions">
                      <Button variant="outline" size="sm" onClick={() => s(r.id)}>
                        Detalii
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="machine-delete"
                        disabled={n}
                        aria-label={'Șterge ' + (r.code || r.name)}
                        onClick={() => l(r.id)}
                      >
                        <Trash2Icon size={14} />
                        Șterge
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {!S.length && (
              <TableRow>
                <TableCell colSpan={8}>Niciun utilaj pentru această selecție.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="table-foot">
          {S.length}
          {
            ' utilaje afișate. Producția bună pe oră reprezintă cantitatea vandabilă, după rebuturi. O poți completa aici sau separat la produs.'
          }
        </div>
      </section>
      <Dialog open={!!T} onOpenChange={(e) => !e && s(null)}>
        <DialogContent className="admin-dialog machine-dialog" saveScope="edition">
          <DialogHeader>
            <DialogTitle>{T?.code || 'Configurare utilaj'}</DialogTitle>
            <DialogDescription>
              Identificare, utilizare și parametrii folosiți la calculul prețurilor.
            </DialogDescription>
          </DialogHeader>
          {T && (
            <>
              <div className="form-grid">
                <div className="span-2">
                  <Field label="Denumirea utilajului">
                    <Input disabled={n} value={T.name} onChange={(e) => O('name', e.target.value)} />
                  </Field>
                </div>
                <Field label="Cod intern">
                  <Input disabled={n} value={T.code || ''} onChange={(e) => O('code', e.target.value)} />
                </Field>
                <Field label="Categorie">
                  <SelectField
                    disabled={n}
                    value={T.categoryId || 'none'}
                    onChange={(e) => {
                      O('categoryId', e === 'none' ? null : e);
                      // 2.23.0: în categoria unui tip standard, utilajul „Alte utilaje” devine de acel tip.
                      (T.process || 'other') === 'other' && MACHINE_KINDS.includes(e) && O('process', e);
                    }}
                    options={y}
                  />
                </Field>
                <Field label="Operație de producție">
                  <SelectField
                    disabled={n}
                    value={T.process || 'other'}
                    onChange={(e) => O('process', e)}
                    options={Object.entries(machineProcessLabels).map(([e, t]) => ({
                      value: e,
                      label: t,
                    }))}
                  />
                </Field>
                {[
                  ['manufacturer', 'Producător'],
                  ['model', 'Model'],
                  ['serialNumber', 'Serie'],
                  ['section', 'Secție'],
                  ['location', 'Locație'],
                ].map(([e, t]) => (
                  <Field key={e} label={t}>
                    <Input
                      data-kind={{ manufacturer: 'company', serialNumber: 'code' }[e] || 'text'}
                      disabled={n}
                      value={T[e] || ''}
                      onChange={(t) => O(e, t.target.value)}
                    />
                  </Field>
                ))}
                <Field label="An fabricație">
                  <NumberInput disabled={n} value={T.year} onChange={(e) => O('year', e)} />
                </Field>
                {/* 2.23.0: cavitățile și stațiile țin de matrițe: doar la injecție, suflare PET și extrudare-suflare. */}
                {(hasMolds(T) ||
                  (machineKind(T) === 'other' && (T.cavities != null || T.stations != null))) && (
                  <>
                    <Field label="Cavități">
                      <UnitNumberInput
                        unit="cavități"
                        disabled={n}
                        value={T.cavities}
                        onChange={(e) => O('cavities', e)}
                      />
                    </Field>
                    <Field label="Stații">
                      <UnitNumberInput
                        unit="stații"
                        disabled={n}
                        value={T.stations}
                        onChange={(e) => O('stations', e)}
                      />
                    </Field>
                  </>
                )}
              </div>
              <Field label="Ce poate produce / operații">
                <Textarea
                  disabled={n}
                  value={T.capabilities || ''}
                  onChange={(e) => O('capabilities', e.target.value)}
                />
              </Field>
              {!!T.warnings?.length && (
                <div className="warning-block">
                  {T.warnings.map((e) => (
                    <p key={e}>{e}</p>
                  ))}
                </div>
              )}
              <section className="machine-parameters">
                <h3>Parametri pentru calcul</h3>
                <div className="form-grid">
                  <Field label="Putere instalată" hint="Poți copia această valoare în consumul mediu">
                    <UnitNumberInput
                      unit="kW"
                      disabled={n}
                      value={T.installedKw}
                      onChange={(e) => O('installedKw', e)}
                    />
                  </Field>
                  <Field label="Consum mediu de lucru" hint="Folosit în costul energiei">
                    <UnitNumberInput
                      unit="kW"
                      disabled={n}
                      value={T.energyKw}
                      onChange={(e) => O('energyKw', e)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={n || T.installedKw == null}
                      onClick={() => O('energyKw', T.installedKw)}
                    >
                      Preia puterea instalată
                    </Button>
                  </Field>
                  <Field label="Operatori alocați">
                    <UnitNumberInput
                      unit="pers."
                      disabled={n}
                      value={T.operators}
                      onChange={(e) => O('operators', e)}
                    />
                  </Field>
                  {!isUtility(T) && (
                    <>
                      <Field label="Unitate de producție">
                        <SelectField
                          disabled={n}
                          value={T.outputUnit ?? 'none'}
                          onChange={(e) => O('outputUnit', e === 'none' ? null : e)}
                          options={[
                            {
                              value: 'none',
                              label: 'Neconfigurată',
                            },
                            ...['buc', 'kg', 'rolă', 'set'].map((e) => ({
                              value: e,
                              label: e,
                            })),
                          ]}
                        />
                      </Field>
                      <Field
                        label="Producție bună / oră (orientativ)"
                        hint="Prețul folosește productivitatea fiecărui reper pe acest utilaj"
                      >
                        <UnitNumberInput
                          unit={(T.outputUnit || 'UM') + ' / oră'}
                          disabled={n || !T.outputUnit}
                          value={T.hourlyOutput}
                          onChange={(e) => O('hourlyOutput', e)}
                        />
                      </Field>
                    </>
                  )}
                  {/* 2.23.0: la utilități amortizarea nu intră în niciun produs (rămâne vizibilă doar dacă e completată, ca să poată fi ștearsă). */}
                  {(!isUtility(T) || T.hourlyCost != null) && (
                    <Field
                      label="Amortizare + întreținere (opțional)"
                      hint="Lei pe oră de funcționare. Necompletat: nu intră în calcul. Completat: se adaugă la costul de producție al produselor fabricate pe utilaj."
                    >
                      <UnitNumberInput
                        unit="lei / oră"
                        label="Amortizare + întreținere"
                        disabled={n}
                        value={T.hourlyCost ?? null}
                        placeholder="—"
                        onChange={(e) => O('hourlyCost', e)}
                      />
                    </Field>
                  )}
                </div>
                {isUtility(T) && (
                  <p className="help-text">
                    Utilitățile (compresoare, răcitoare, boostere) nu au producție proprie: costul lor intră
                    în cheltuielile indirecte de producție.
                  </p>
                )}
              </section>
              {!isUtility(T) && <MachineCostBlock state={e} m={T} go={r} />}
              <MachineProducts state={e} machine={T} go={r} />
              {T.capacityNote && (
                <div className="machine-source">
                  <b>
                    {'Capacitate tehnică: '}
                    {T.capacityNote} {T.capacityUnit}
                  </b>
                  <p>Valoare de referință. Nu se transformă automat în productivitate pentru prețuri.</p>
                </div>
              )}
              <section>
                <h3>Familii de produse compatibile</h3>
                <div className="check-grid">
                  {familyOptions.map((t) => (
                    <CheckboxField
                      key={t.value}
                      disabled={n || e.products.some((e) => e.machineId === T.id && e.family === t.value)}
                      checked={T.families.includes(t.value)}
                      onChange={(e) =>
                        O('families', e ? [...T.families, t.value] : T.families.filter((e) => e !== t.value))
                      }
                    >
                      {t.label}
                    </CheckboxField>
                  ))}
                </div>
                <p className="muted">
                  Compatibilitatea permite alocarea din Produse. Utilitățile și operațiile auxiliare pot
                  rămâne fără familie. Pentru eliminarea unei familii folosite, realocă întâi produsele.
                </p>
              </section>
              <Field label="Observații">
                <Textarea disabled={n} value={T.note} onChange={(e) => O('note', e.target.value)} />
              </Field>
              <CheckboxField disabled={n} checked={T.active} onChange={(e) => O('active', e)}>
                Utilaj activ
              </CheckboxField>
              <div className="machine-detail-footer">
                <small>Modificările se salvează împreună cu revizia de politică.</small>
                <Button onClick={() => s(null)}>Gata</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!E} onOpenChange={(e) => !e && l(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {'Ștergi '}
              {E?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {/* 2.15.0: utilajul folosit (produse, trasee, reguli) nu se șterge. */}
              {machineUses.length
                ? 'Utilajul nu se poate șterge: ' +
                  usedByTitle(machineUses, 'apare în') +
                  ' Alocă întâi alt utilaj acolo sau dezactivează-l.'
                : 'Utilajul va fi eliminat din ediția în lucru. Ofertele și edițiile publicate rămân păstrate.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anulează</AlertDialogCancel>
            <AlertDialogAction
              disabled={n || machineUses.length > 0}
              variant="destructive"
              onClick={() => {
                !E ||
                  n ||
                  machineUses.length > 0 ||
                  (t((e) => deleteMachine(e, E.id)),
                  h((e) => e.filter((e) => e !== E.id)),
                  o === E.id && s(null),
                  l(null));
              }}
            >
              Șterge utilajul
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <MachineCategoriesDialog state={e} edit={t} locked={n} open={i} onClose={() => a(false)} />
    </>
  );
}

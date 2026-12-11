import * as React from 'react';
import { focusTo, useFocus } from '../lib/focus';
import './closures.css';
import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { CheckboxField, Field, Input, NativeSelect, UnitNumberInput } from '../components/ui/form-controls';
import { formatNumber, segmentNames } from '../lib/format';
import {
  FLEX_FAMILY,
  FLEX_GEOMETRIES,
  FLEX_RATE_UNITS,
  FLEX_STEP_KINDS,
  FLEX_STEP_WHEN,
  createFlexDefaults,
  flexPackingText,
} from '../engine/flex';
import { DRAWING_TEMPLATES } from '../engine/drawing';
import { editFlexSettings, flexView } from './flex-settings';
import { FlexConfigFields, FlexWeights } from './flex-ui';
import { randomId } from './SalesWizard';
import { usedBy, usedByTitle } from '../engine/integrity';
import {
  MachineLink,
  StepCost,
  chooseStepMachine,
  stepHints,
  stepMachineOptions,
} from './products/production-cells';

// Ambalaje flexibile: familiile de produse cu regulile lor — geometria (formula gramajului), valorile implicite,
// traseul de producție, minimele de fabricație și adaosul propriu. Produsele preiau regulile familiei.

export function newFlexStep(kind = 'converting') {
  return {
    id: randomId(),
    name: FLEX_STEP_KINDS.find((k) => k.value === kind)?.label.split(' (')[0] || 'Pas',
    kind,
    when: kind === 'printing' ? 'printed' : 'always',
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
  };
}

/** Traseul de producție: pașii în ordine, fiecare cu utilajul, productivitatea și costurile lui. */
export function RouteEditor({ state, route, onChange, locked, printable = true, go }) {
  let machines = (state.machines || []).filter((m) => m.families.includes(FLEX_FAMILY)),
    filmMachines = machines.filter((m) => m.active).length,
    set = (i, patch) => onChange(route.map((s, k) => (k === i ? { ...s, ...patch } : s))),
    move = (i, d) => {
      let r = [...route];
      [r[i], r[i + d]] = [r[i + d], r[i]];
      onChange(r);
    },
    n = (s, i, key, unit, label, placeholder, extra = {}) => (
      <Field label={label}>
        <UnitNumberInput
          unit={unit}
          label={label + ' · ' + s.name}
          disabled={locked}
          value={s[key] ?? null}
          placeholder={placeholder}
          onChange={(v) => set(i, { [key]: v })}
          {...extra}
        />
      </Field>
    );
  return (
    <div className="route-editor">
      {route.map((s, i) => {
        // 2.22.0: indiciile vin din utilaj sau din media familiei de utilaje a pasului.
        let h = stepHints(state, s);
        return (
          <div key={s.id} className="route-step" data-kind={s.kind}>
            <div className="route-step-head">
              <b>{i + 1}</b>
              <Input
                aria-label={'Denumirea pasului ' + (i + 1)}
                disabled={locked}
                value={s.name}
                maxLength={100}
                onChange={(e) => set(i, { name: e.target.value })}
              />
              <NativeSelect
                label={'Tipul pasului ' + s.name}
                disabled={locked}
                value={s.kind}
                options={FLEX_STEP_KINDS}
                onChange={(v) => set(i, { kind: v })}
              />
              <NativeSelect
                label={'Când se aplică ' + s.name}
                disabled={locked}
                value={s.when}
                options={printable ? FLEX_STEP_WHEN : FLEX_STEP_WHEN.filter((w) => w.value === 'always')}
                onChange={(v) => set(i, { when: v })}
              />
              <NativeSelect
                label={'Utilajul pasului ' + s.name}
                disabled={locked}
                value={s.machineGroupId ? 'g:' + s.machineGroupId : (s.machineId ?? '')}
                // 2.22.0: familiile de utilaje (media), apoi utilajele potrivite pasului (extrudere, imprimare, sudeze).
                options={stepMachineOptions(state, s, 'Fără utilaj (valori proprii)')}
                onChange={(v) => set(i, chooseStepMachine(state, s, v || null))}
              />
              <span className="route-step-actions">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Mută mai sus"
                  disabled={locked || i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUpIcon size={13} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Mută mai jos"
                  disabled={locked || i === route.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDownIcon size={13} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={'Șterge pasul ' + s.name}
                  disabled={locked}
                  onClick={() => onChange(route.filter((_, k) => k !== i))}
                >
                  <Trash2Icon size={13} />
                </Button>
              </span>
            </div>
            <div className="route-step-grid">
              <Field label="Productivitate">
                <div className="rate-pair">
                  <UnitNumberInput
                    unit=""
                    label={'Productivitate · ' + s.name}
                    disabled={locked}
                    value={s.rate}
                    placeholder={h.rate ?? 'De completat'}
                    onChange={(v) => set(i, { rate: v })}
                  />
                  <NativeSelect
                    label={'Unitate productivitate · ' + s.name}
                    disabled={locked}
                    value={s.rateUnit}
                    options={FLEX_RATE_UNITS}
                    onChange={(v) => set(i, { rateUnit: v })}
                  />
                </div>
              </Field>
              {n(s, i, 'scrapPct', '%', 'Rebut', '0', { percent: true })}
              {n(s, i, 'operators', 'pers.', 'Operatori', h.operators ?? 'de completat')}
              {n(s, i, 'energyKw', 'kW', 'Consum', h.energy ?? 'de completat')}
              {n(s, i, 'hourlyCost', 'lei / oră', 'Amortizare + întreținere', h.cost ?? '—')}
              {n(s, i, 'extraLeiKg', 'lei / kg', 'Consumabile', '0')}
              {s.kind === 'printing' && n(s, i, 'extraPerColor', 'lei / kg', '+ pe culoare', '0')}
              {n(s, i, 'setupLei', 'lei / comandă', 'Pregătire', '0')}
              {s.kind === 'printing' && n(s, i, 'setupPerColor', 'lei', '+ clișeu / culoare', '0')}
            </div>
            <StepCost state={state} s={s} />
            {(s.machineId || s.machineGroupId) && (
              <div className="route-step-link">
                <MachineLink state={state} go={go} machineId={s.machineId} groupId={s.machineGroupId} />
                {h.group && (
                  <small className="muted">
                    {' · media din ' +
                      h.group.count +
                      ' utilaje (productivitate: ' +
                      h.group.rateCount +
                      ', operatori: ' +
                      h.group.operatorsCount +
                      ', consum: ' +
                      h.group.energyCount +
                      ' completate)'}
                  </small>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className="route-add">
        {FLEX_STEP_KINDS.map((k) => (
          <Button
            key={k.value}
            size="sm"
            variant="outline"
            disabled={locked || route.length >= 12}
            onClick={() => onChange([...route, newFlexStep(k.value)])}
          >
            <PlusIcon size={13} />
            {k.label.split(' (')[0]}
          </Button>
        ))}
      </div>
      {!filmMachines && (
        <p className="warning-block">
          Niciun utilaj nu are secția {'„Ambalaje flexibile”'}: o bifezi în Costuri → Utilaje (coloana Utilaj
          / model), apoi îl alegi aici.
        </p>
      )}
      <p className="help-text">
        Utilajul ales aduce operatorii, consumul și productivitatea din fișa lui (câmpurile goale le preiau);
        o valoare scrisă pe pas are prioritate.
      </p>
      <p className="help-text">
        Costul fiecărui pas = cantitatea care intră în pas × (operatori × cost orar personal + kW × tarif +
        amortizare și întreținere, dacă e completată) ÷ productivitate + consumabile + pregătire ÷ cantitatea
        comandată. Rebutul unui pas mărește cantitatea prelucrată de pașii dinainte; decupajul se adaugă la
        ultimul pas de confecționare. Fiecare cost aparține unui singur pas, deci nu se dublează.
        Productivitatea în buc/min se raportează la bucata brută, cea în m/min la folia care intră în mașină
        (tubul, la saci).
      </p>
    </div>
  );
}

function MinimumField({ value, onChange, locked, label }) {
  let v = value || { qty: null, unit: 'kg' };
  return (
    <Field label={label}>
      <div className="rate-pair">
        <UnitNumberInput
          unit=""
          label={label}
          disabled={locked}
          value={v.qty}
          placeholder="fără minim"
          onChange={(q) => onChange(q == null ? null : { ...v, qty: q })}
        />
        <NativeSelect
          label={label + ' · unitate'}
          disabled={locked}
          value={v.unit}
          options={[
            { value: 'kg', label: 'kg / reper' },
            { value: 'buc', label: 'bucăți / reper' },
          ]}
          onChange={(u) => onChange({ qty: v.qty ?? 0, unit: u })}
        />
      </div>
    </Field>
  );
}

export function FlexiblePage({ state, edit, locked, go }) {
  let fs = flexView(state),
    [sel, setSel] = React.useState(fs.families[0]?.id),
    // Salt din Cheltuieli: familia care folosește materia primă. Rețetele (lista comună) sunt în Cheltuieli → Materie primă.
    _focus = useFocus('flexible', (t) =>
      t.familyId
        ? setSel(t.familyId)
        : (t.view === 'recipes' || t.recipeId) &&
          focusTo(go, 'expenses', { tab: 'materials', kind: 'recipe', recipeId: t.recipeId }),
    ),
    fam = fs.families.find((f) => f.id === sel) || fs.families[0],
    idx = fs.families.indexOf(fam),
    counts = Object.fromEntries(
      fs.families.map((f) => [f.id, (state.products || []).filter((p) => p.flex?.familyId === f.id).length]),
    ),
    // 2.15.0: familia folosită (produse, rețete) nu se șterge.
    famUses = fam ? usedBy(state, 'flexFamily', fam.id) : [],
    up = (fn) =>
      editFlexSettings(edit, (x) => {
        fn(x.families[idx], x);
      }),
    sample = { ...fam?.defaults, familyId: fam?.id };
  return (
    <div className="flexible-page">
      <section className="panel flex-intro">
        <div>
          <h2>Familii de ambalaje flexibile</h2>
          <p className="muted">
            Totul se calculează pe kilogram. Familia definește formula gramajului (geometria), traseul de
            producție, minimele de fabricație și, opțional, adaosul propriu. Produsele și reperele configurate
            la ofertare preiau aceste reguli. Materiile prime și rețetele (comune cu Flacoane PE/PP și
            Injecție), ambalarea și transportul sunt în Cheltuieli.
          </p>
        </div>
        <Button variant="outline" onClick={() => go?.('expenses')}>
          Cheltuieli
          <ArrowRightIcon size={14} />
        </Button>
      </section>
      {
        <div className="flex-layout">
          <aside className="panel flex-family-list">
            {fs.families.map((f) => (
              <button key={f.id} data-selected={f.id === fam?.id || undefined} onClick={() => setSel(f.id)}>
                <b>{f.name}</b>
                <small>
                  {FLEX_GEOMETRIES.find((g) => g.value === f.geometry)?.label.split(' (')[0]}
                  {' · '}
                  {counts[f.id]} {counts[f.id] === 1 ? 'produs' : 'produse'}
                  {f.active === false ? ' · inactivă' : ''}
                </small>
              </button>
            ))}
            <Button
              size="sm"
              variant="outline"
              disabled={locked}
              onClick={() => {
                let id = randomId();
                editFlexSettings(edit, (x) =>
                  x.families.push({
                    ...structuredClone(x.families.find((f) => f.geometry === 'bag') || x.families[0]),
                    id,
                    name: 'Familie nouă',
                    active: true,
                  }),
                );
                setSel(id);
              }}
            >
              <PlusIcon size={13} />
              Familie
            </Button>
          </aside>
          {fam && (
            <section className="panel panel-pad flex-family-editor">
              <div className="flex-section">
                <h3>Familia</h3>
                <div className="flex-config-grid">
                  <Field label="Denumire">
                    <Input
                      aria-label="Denumirea familiei"
                      disabled={locked}
                      value={fam.name}
                      maxLength={250}
                      onChange={(e) => up((f) => (f.name = e.target.value))}
                    />
                  </Field>
                  <Field label="Geometrie (formula gramajului)">
                    <NativeSelect
                      label="Geometria familiei"
                      disabled={locked || counts[fam.id] > 0}
                      value={fam.geometry}
                      options={FLEX_GEOMETRIES}
                      onChange={(v) =>
                        up((f) => {
                          ((f.geometry = v),
                            (f.defaults = { ...createFlexDefaults(v), materials: f.defaults.materials }));
                        })
                      }
                    />
                  </Field>
                  {fam.geometry === 'bag' && (
                    <Field label="Desen tehnic">
                      <NativeSelect
                        label="Desenul tehnic al familiei"
                        disabled={locked}
                        value={fam.drawing || ''}
                        options={DRAWING_TEMPLATES}
                        onChange={(v) => up((f) => (f.drawing = v || null))}
                      />
                    </Field>
                  )}
                  <div className="flex-checks">
                    <CheckboxField
                      disabled={locked}
                      checked={fam.printable !== false}
                      onChange={(v) => up((f) => (f.printable = v))}
                    >
                      Se poate imprima
                    </CheckboxField>
                    <CheckboxField
                      disabled={locked}
                      checked={fam.active !== false}
                      onChange={(v) => up((f) => (f.active = v))}
                    >
                      Activă la ofertare
                    </CheckboxField>
                  </div>
                  <Field label="Unități de ofertare">
                    <div className="flex-checks">
                      {['kg', 'buc', 'set', 'rolă'].map((u) => (
                        <CheckboxField
                          key={u}
                          disabled={
                            locked || u === 'kg' || (fam.geometry === 'film' && ['buc', 'set'].includes(u))
                          }
                          checked={(fam.units || ['kg']).includes(u)}
                          onChange={(v) =>
                            up((f) => {
                              f.units = ['kg', 'buc', 'set', 'rolă'].filter((x) =>
                                x === u ? v : (f.units || ['kg']).includes(x),
                              );
                            })
                          }
                        >
                          {u}
                        </CheckboxField>
                      ))}
                    </div>
                  </Field>
                </div>
                {counts[fam.id] > 0 && (
                  <p className="help-text">Geometria nu se mai schimbă după ce familia are produse.</p>
                )}
              </div>
              <div className="flex-section">
                <h3>Valori implicite pentru un reper nou</h3>
                <FlexConfigFields
                  fs={fs}
                  fam={fam}
                  cfg={sample}
                  locked={locked}
                  withPrint={false}
                  onChange={(patch) => up((f) => Object.assign(f.defaults, patch))}
                />
                <FlexWeights fs={fs} fam={fam} cfg={sample} product={{ flex: sample }} />
              </div>
              <div className="flex-section">
                <h3>Traseul de producție</h3>
                <RouteEditor
                  go={go}
                  state={state}
                  route={fam.route}
                  locked={locked}
                  printable={fam.printable !== false}
                  onChange={(r) => up((f) => (f.route = r))}
                />
              </div>
              <div className="flex-section">
                <h3>Minime de fabricație</h3>
                <div className="flex-config-grid">
                  <MinimumField
                    label="Neimprimat"
                    locked={locked}
                    value={fam.minimums?.unprinted}
                    onChange={(v) => up((f) => ((f.minimums ??= {}), (f.minimums.unprinted = v)))}
                  />
                  {fam.printable !== false && (
                    <MinimumField
                      label="Imprimat (personalizat)"
                      locked={locked}
                      value={fam.minimums?.printed}
                      onChange={(v) => up((f) => ((f.minimums ??= {}), (f.minimums.printed = v)))}
                    />
                  )}
                </div>
                <p className="help-text">
                  Minimul este al produsului, separat de pragurile comerciale ale clientului. Se aplică
                  reperelor fabricate la comandă și nu se reduce prin politica distribuitorilor. Un minim în
                  bucăți se verifică întotdeauna în bucăți, oricare ar fi unitatea ofertei.
                </p>
              </div>
              <div className="flex-section">
                <h3>Adaos propriu familiei (opțional)</h3>
                <div className="flex-rates">
                  {Object.entries(segmentNames).map(([k, label]) => (
                    <Field key={k} label={label}>
                      <UnitNumberInput
                        unit="%"
                        percent
                        label={'Adaos ' + label + ' · ' + fam.name}
                        disabled={locked}
                        value={fam.rates?.[k] ?? null}
                        placeholder="politica"
                        onChange={(v) =>
                          up((f) => {
                            f.rates = { ...(f.rates || {}) };
                            v == null ? delete f.rates[k] : (f.rates[k] = v);
                          })
                        }
                      />
                    </Field>
                  ))}
                </div>
                <p className="help-text">
                  Gol = adaosul din Politici comerciale. Producătorii se încadrează după kilogramele fiecărui
                  reper (praguri în Politici comerciale → Încadrare clienți).
                </p>
              </div>
              <div className="flex-section flex-family-foot">
                <span className="muted">
                  {'Ambalare: '}
                  {flexPackingText(fam.packing, fam.packagingLeiKg)}
                  {' · Palet: '}
                  {fam.kgPerPallet == null ? 'de completat' : formatNumber(fam.kgPerPallet, 0) + ' kg'}
                  {' (Cheltuieli)'}
                </span>
                <Button
                  variant="ghost"
                  disabled={locked || famUses.length > 0 || fs.families.length <= 1}
                  title={usedByTitle(famUses)}
                  onClick={() => {
                    editFlexSettings(edit, (x) => x.families.splice(idx, 1));
                    setSel(fs.families.find((f) => f.id !== fam.id)?.id);
                  }}
                >
                  <Trash2Icon size={14} />
                  Șterge familia
                </Button>
              </div>
            </section>
          )}
        </div>
      }
    </div>
  );
}

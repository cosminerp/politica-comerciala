import * as React from 'react';
import './closures.css';
import { ArrowRightIcon, UsersIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { CheckboxField, Field, UnitNumberInput } from '../components/ui/form-controls';
import { formatLei, formatNumber, sectionNames } from '../lib/format';
import { CLOSURE_FAMILIES, createClosureSettings } from '../engine/closures';
import { closureMaterialUsage, preformUsage } from '../engine/usage';
import { flash, focusTo } from '../lib/focus';
import { UsagePanel, UsageToggle } from './material-usage';
import { purchaseUsage } from '../engine/purchase';
import { purchaseUsageGroup } from './purchase/purchase-ui';

// Zonele „Capace, mânere, pompițe” din Cheltuieli. Flacoanele și borcanele rămân în zona lor, neschimbate.

export function editClosureSettings(edit, fn) {
  edit((s) => {
    s.closureSettings ??= createClosureSettings();
    fn(s.closureSettings, s);
  });
}

// 2.16.0: zonele poartă numele secțiilor de producție (redenumibile).
export var ZONE_NAMES = {
  get bottles() {
    return sectionNames.pet + ' · ' + sectionNames.blow;
  },
  get closures() {
    return sectionNames.injection + ' · capace, mânere, pompițe';
  },
  get flexible() {
    return sectionNames.film;
  },
  get common() {
    return (
      'Materii prime și rețete · ' + [sectionNames.film, sectionNames.blow, sectionNames.injection].join(', ')
    );
  },
  purchase: 'Produse cumpărate',
};

export function ZoneDivider({ kind, label }) {
  return <div className={'zone-divider zone-divider-' + kind}>{label || ZONE_NAMES[kind]}</div>;
}

export function ExpenseZone({ title, hint, children, kind }) {
  return (
    <section className={'panel expense-zone expense-zone-' + kind}>
      <div className="expense-zone-title">
        <span className="expense-zone-tag">{ZONE_NAMES[kind]}</span>
        <div>
          <h2>{title}</h2>
          {hint && <p className="muted">{hint}</p>}
        </div>
      </div>
      <div className="panel-pad">{children}</div>
    </section>
  );
}

function SettingField({ state, edit, locked, name, label, unit }) {
  let view = state.closureSettings || createClosureSettings();
  return (
    <div className="expense-card">
      <Field label={label}>
        <UnitNumberInput
          unit={unit}
          label={label + ' (capace)'}
          disabled={locked}
          value={view[name]}
          onChange={(v) =>
            editClosureSettings(edit, (c) => {
              c[name] = name === 'palletCost' ? (v ?? 0) : v;
            })
          }
        />
      </Field>
    </div>
  );
}

export function ClosureMaterialsZone({ state, edit, locked, go, focus }) {
  let view = state.closureSettings || createClosureSettings(),
    [open, setOpen] = React.useState(null),
    made = (p) =>
      CLOSURE_FAMILIES.includes(p.family) && (p.model || state.categories[p.family]?.model) !== 'purchase',
    usage = React.useMemo(
      () =>
        Object.fromEntries(
          [...view.materials.map((m) => m.id), 'masterbatch'].map((id) => [
            id,
            closureMaterialUsage(state, id, made),
          ]),
        ),
      [state.products, state.closureSettings, state.categories],
    ),
    cards = [
      ...view.materials.map((m, i) => ({
        id: m.id,
        name: m.name,
        value: m.eurKg,
        set: (c, v) => (c.materials[i].eurKg = v),
      })),
      {
        id: 'masterbatch',
        name: 'Masterbatch (colorant)',
        value: view.masterbatchEurKg ?? null,
        placeholder: 'Doar dacă se folosește',
        set: (c, v) => (c.masterbatchEurKg = v),
      },
    ],
    bought = React.useMemo(
      () => Object.fromEntries(cards.map((c) => [c.id, purchaseUsage(state, 'closure:' + c.id)])),
      [state],
    ),
    current = cards.find((c) => c.id === open);
  React.useEffect(() => {
    focus?.kind === 'closure' &&
      focus.materialId &&
      (setOpen(focus.materialId), flash('[data-closure-material="' + focus.materialId + '"]'));
  }, [focus]);
  return (
    <ExpenseZone
      kind="closures"
      title="Materie primă pentru capace și mânere"
      hint="Prețul granulelor și al masterbatch-ului pe kilogram. În fiecare produs fabricat alegi materialul, gramajul și procentul de masterbatch."
    >
      <div className="expense-grid">
        {cards.map((m) => (
          <div key={m.id} className="expense-card" data-closure-material={m.id}>
            <Field label={m.name}>
              <UnitNumberInput
                unit="€ / kg"
                label={'Preț ' + m.name}
                disabled={locked}
                value={m.value}
                placeholder={m.placeholder}
                onChange={(v) => editClosureSettings(edit, (c) => m.set(c, v))}
              />
            </Field>
            <UsageToggle
              count={usage[m.id].length + bought[m.id].length}
              open={open === m.id}
              label={'Unde se folosește ' + m.name}
              onClick={() => setOpen(open === m.id ? null : m.id)}
            />
          </div>
        ))}
      </div>
      {current && (
        <div className="usage-box">
          <UsagePanel
            groups={[
              {
                title: 'Produse fabricate cu ' + current.name,
                items: usage[current.id].map((p) => ({
                  key: p.id,
                  label: p.name,
                  sub: [p.group, p.pct != null && formatNumber(p.pct * 100, 1) + '%', !p.active && 'inactiv']
                    .filter(Boolean)
                    .join(' · '),
                  inactive: !p.active,
                  onClick: () => focusTo(go, 'costs', { productId: p.id }),
                })),
              },
              purchaseUsageGroup(state, 'closure:' + current.id, go, current.name),
            ]}
          />
        </div>
      )}
    </ExpenseZone>
  );
}

export function BottleMaterialsZone({ state, go }) {
  let [open, setOpen] = React.useState(null),
    [all, setAll] = React.useState(false),
    list = React.useMemo(
      () => (state ? preformUsage(state) : []),
      [state?.products, state?.preforms, state?.preformOffers],
    ),
    shown = all ? list : list.slice(0, 12);
  return (
    <ExpenseZone
      kind="bottles"
      title="Materie primă pentru flacoane și borcane"
      hint="Pentru flacoane și borcane materia primă este preforma: prețurile pe furnizori și gramaje sunt în Preforme & furnizori. Mai jos: preformele folosite de produse."
    >
      {list.length > 0 && (
        <table className="flex-table preform-usage-table">
          <thead>
            <tr>
              <th>Preforma</th>
              <th>Furnizori activi</th>
              <th>Folosită în</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((f) => (
              <React.Fragment key={f.id}>
                <tr className={open === f.id ? 'usage-open' : undefined}>
                  <td>
                    <button
                      type="button"
                      className="row-link"
                      title="Deschide preforma în Preforme & furnizori"
                      onClick={() => focusTo(go, 'preforms', { preformId: f.id })}
                    >
                      {f.name}
                    </button>
                  </td>
                  <td>{f.suppliers || <span className="muted">niciunul</span>}</td>
                  <td>
                    <UsageToggle
                      count={f.products.length}
                      open={open === f.id}
                      label={'Produsele cu preforma ' + f.name}
                      onClick={() => setOpen(open === f.id ? null : f.id)}
                    />
                  </td>
                </tr>
                {open === f.id && (
                  <tr className="usage-row">
                    <td colSpan={3}>
                      <UsagePanel
                        groups={[
                          {
                            title: 'Produse',
                            items: f.products.map((p) => ({
                              key: p.id,
                              label: p.name,
                              sub: p.group + (p.active ? '' : ' · inactiv'),
                              inactive: !p.active,
                              onClick: () => focusTo(go, 'costs', { productId: p.id }),
                            })),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      )}
      <div className="usage-actions">
        {list.length > 12 && (
          <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>
            {all ? 'Arată mai puține' : 'Toate cele ' + list.length + ' preforme folosite'}
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={() => go?.('preforms')}>
          Deschide Preforme & furnizori
          <ArrowRightIcon size={14} />
        </Button>
      </div>
    </ExpenseZone>
  );
}

export function ClosurePackagingZone({ state, edit, locked }) {
  let p = { state, edit, locked };
  return (
    <ExpenseZone
      kind="closures"
      title="Ambalare pentru capace, mânere și pompițe"
      hint="Aceeași cutie și același sac pentru toate; în fiecare produs completezi câte bucăți intră într-o cutie. Taxa pe ambalaj se aplică după greutate."
    >
      <div className="expense-grid">
        <SettingField {...p} name="boxPrice" label="Cutie de carton" unit="lei / cutie" />
        <SettingField {...p} name="boxGrams" label="Greutate cutie" unit="g" />
        <SettingField {...p} name="sackPrice" label="Sac" unit="lei / sac" />
        <SettingField {...p} name="sackGrams" label="Greutate sac" unit="g" />
        <SettingField {...p} name="palletCost" label="Palet + folie (opțional)" unit="lei / palet" />
      </div>
      <p className="subtle-note">
        {'Taxa pe ambalaj folosită: '}
        {formatNumber(state.config.packagingTax ?? 0, 2)}
        {' lei / kg (aceeași ca la flacoane).'}
      </p>
    </ExpenseZone>
  );
}

export function ClosureTransportZone({ state, edit, locked }) {
  let p = { state, edit, locked },
    c = state.config;
  return (
    <ExpenseZone
      kind="closures"
      title="Capace, mânere și pompițe · cutii pe palet și paleți în cursă"
      hint="Pe un palet intră un anumit număr de cutii, iar într-un transport un anumit număr de paleți. Tarifele (lei/km, Pallex) sunt în Transport · costuri."
    >
      <div className="expense-grid">
        <SettingField {...p} name="boxesPerPallet" label="Cutii pe palet" unit="cutii" />
        <SettingField {...p} name="palletsTruck" label="Paleți în mașina noastră (Camion)" unit="paleți" />
        <SettingField {...p} name="palletsTir" label="Paleți în camion mare (TIR)" unit="paleți" />
      </div>
      <p className="subtle-note">
        {'Tarifele sunt aceleași ca la flacoane: Camion '}
        {formatNumber(c.truckKm ?? 0, 2)}
        {' lei/km × '}
        {formatNumber(c.truckReturn ?? 0, 0)}
        {', TIR '}
        {formatNumber(c.tirKm ?? 0, 2)}
        {' lei/km, Pallex '}
        {formatNumber(state.transportPolicy?.pallexPrice ?? 0, 0)}
        {' lei/palet. Pe bucată: cost transport ÷ (paleți × cutii pe palet × bucăți în cutie).'}
      </p>
    </ExpenseZone>
  );
}

var STAFF_NAMES = { salary: 'costul lunar', meal: 'bonul', days: 'zilele', hours: 'orele' };

/**
 * Costul pe oră al unui operator, cu valorile folosite efectiv în calcul: (cost lunar ÷ zile + bon zilnic) ÷ ore.
 * `inherited`: valorile preluate de la flacoane (nebifate ca proprii).
 */
export function OperatorCost({ v, inherited = [], note }) {
  let hour = (v.salary / v.days + v.meal) / v.hours,
    n = (x) => formatNumber(x ?? 0, Number.isInteger(x) ? 0 : 2);
  return (
    <div className="expense-result" data-operator-cost>
      <UsersIcon />
      <div>
        <span>Cost calculat pentru un operator</span>
        <strong>
          {formatLei(Number.isFinite(hour) ? hour : 0, 2)}
          {' / oră'}
        </strong>
        <small>
          {'(' +
            n(v.salary) +
            ' lei ÷ ' +
            n(v.days) +
            ' zile + ' +
            n(v.meal) +
            ' lei bon) ÷ ' +
            n(v.hours) +
            ' ore'}
          {inherited.length > 0 &&
            '. ' +
              (inherited.length === 4
                ? 'Toate valorile sunt'
                : inherited
                    .map((k) => STAFF_NAMES[k])
                    .join(', ')
                    .replace(/^./, (c) => c.toUpperCase()) + (inherited.length === 1 ? ' este' : ' sunt')) +
              ' aceleași ca la flacoane'}
          {'. ' + (note || 'Intră în prețul fiecărui produs, împărțit la productivitatea utilajului.')}
        </small>
      </div>
    </div>
  );
}

/** Valori proprii pentru capace (salarii, energie, rebut, indirecte). Gol = aceleași ca la flacoane. */
export function ClosureOverridesZone({
  state,
  edit,
  locked,
  items,
  units,
  title,
  hint,
  families = CLOSURE_FAMILIES,
  kind = 'closures',
  suffix = 'capace',
}) {
  let own = state.expenseOverrides?.[families[0]] || {};
  return (
    <ExpenseZone kind={kind} title={title} hint={hint}>
      <div className="expense-grid">
        {items.map(([key, label, , percent]) => {
          let has = own[key] != null;
          return (
            <div key={key} className="expense-card" data-cost={key}>
              <Field label={label}>
                <UnitNumberInput
                  unit={units[key]}
                  label={label + ' (' + suffix + ')'}
                  percent={percent}
                  disabled={locked || !has}
                  value={has ? own[key] : state.config[key]}
                  onChange={(v) =>
                    edit((s) => {
                      s.expenseOverrides ??= {};
                      for (let f of families)
                        ((s.expenseOverrides[f] ??= {}), (s.expenseOverrides[f][key] = v));
                    })
                  }
                />
              </Field>
              <CheckboxField
                disabled={locked}
                checked={has}
                onChange={(on) =>
                  edit((s) => {
                    s.expenseOverrides ??= {};
                    for (let f of families)
                      on
                        ? ((s.expenseOverrides[f] ??= {}), (s.expenseOverrides[f][key] = s.config[key]))
                        : s.expenseOverrides[f] && delete s.expenseOverrides[f][key];
                  })
                }
              >
                {'Valoare proprie pentru ' + suffix}
              </CheckboxField>
            </div>
          );
        })}
      </div>
      {items.some(([key]) => key === 'salary') && (
        <OperatorCost
          v={Object.fromEntries(
            ['salary', 'meal', 'days', 'hours'].map((k) => [k, own[k] ?? state.config[k]]),
          )}
          inherited={['salary', 'meal', 'days', 'hours'].filter((k) => own[k] == null)}
        />
      )}
    </ExpenseZone>
  );
}

import * as React from 'react';
import { usedBy, usedByTitle } from '../engine/integrity';
import './closures.css';
import { PlusIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { Field, Input, NativeSelect, UnitNumberInput } from '../components/ui/form-controls';
import { formatNumber } from '../lib/format';
import { createFlexSettings, createSegmentTiers } from '../engine/flex';
import { ExpenseZone } from './closure-settings';
import { randomId } from './SalesWizard';
import { flexMaterialUsage } from '../engine/usage';
import { flash } from '../lib/focus';
import { UsagePanel, UsageToggle, flexUsageGroups, useClientMaterialUsage } from './material-usage';
import { purchaseMaterialRefs, purchaseUsage } from '../engine/purchase';
import { purchaseUsageGroup } from './purchase/purchase-ui';
import { CalcValue } from '../components/CalcValue';
import { LINK, fxRow, nf, palletLotRows } from '../lib/calc-explain';

// Zonele „Ambalaje flexibile” din Cheltuieli: materii prime (densitate + preț), ambalare și transport pe kilogram.

/** Pornește calculatorul pe kilogram: familiile implicite preiau denumirile categoriilor flexibile existente. */
export function seedFlexSettings(state) {
  let fs = createFlexSettings();
  for (let c of state.flexCategories || []) {
    let f = fs.families.find((x) => x.id === c.id);
    f ? (f.name = c.name) : fs.families.push({ ...structuredClone(fs.families[1]), id: c.id, name: c.name });
  }
  return fs;
}

export function editFlexSettings(edit, fn) {
  edit((s) => {
    s.flexSettings ??= seedFlexSettings(s);
    s.segmentTiers ??= createSegmentTiers();
    fn(s.flexSettings, s);
  });
}

export var flexView = (state) => state.flexSettings || seedFlexSettings(state);

export function FlexMaterialsZone({ state, edit, locked, go, focus }) {
  let fs = flexView(state),
    fx = state.config?.fx,
    clients = useClientMaterialUsage(!!go),
    [open, setOpen] = React.useState(null),
    usage = React.useMemo(
      () => Object.fromEntries(fs.materials.map((m) => [m.id, flexMaterialUsage(state, m.id)])),
      [state.products, state.flexSettings],
    ),
    bought = React.useMemo(
      () => Object.fromEntries(fs.materials.map((m) => [m.id, purchaseUsage(state, 'flex:' + m.id)])),
      [state],
    ),
    // Un produs cumpărat indexat după material și cu materialul în compoziție se numără o singură dată.
    extra = (id) => (bought[id] || []).filter((x) => !usage[id]?.products.some((p) => p.id === x.id)).length,
    refs = (id) => purchaseMaterialRefs(state, 'flex:' + id),
    count = (id) => (usage[id]?.total || 0) + (clients[id]?.length || 0) + extra(id);
  React.useEffect(() => {
    // Salt din produs / rețetă: deschide materia primă cerută.
    focus?.kind === 'flex' &&
      focus.materialId &&
      (setOpen(focus.materialId), flash('[data-material="' + focus.materialId + '"]'));
  }, [focus]);
  return (
    <ExpenseZone
      kind="common"
      title="Materii prime"
      hint="Lista comună pentru ambalaje flexibile, flacoane PE/PP și injecție: densitatea (g/cm³, folosită la gramajul flexibilelor) și prețul pe kilogram. Din ele se fac rețetele de mai jos. Apasă „Folosit în” ca să vezi rețetele, familiile și produsele care folosesc materialul."
    >
      <table className="flex-table flex-materials-table">
        <thead>
          <tr>
            <th>Material</th>
            <th>Densitate</th>
            <th>Preț</th>
            <th>Folosit în</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {fs.materials.map((m, i) => (
            <React.Fragment key={m.id}>
              <tr data-material={m.id} className={open === m.id ? 'usage-open' : undefined}>
                <td>
                  <Input
                    aria-label={'Denumire material ' + (i + 1)}
                    disabled={locked}
                    value={m.name}
                    maxLength={250}
                    onChange={(e) =>
                      editFlexSettings(edit, (f) => {
                        f.materials[i].name = e.target.value;
                      })
                    }
                  />
                </td>
                <td>
                  <UnitNumberInput
                    unit="g/cm³"
                    label={'Densitate ' + m.name}
                    disabled={locked}
                    value={m.density}
                    onChange={(v) =>
                      editFlexSettings(edit, (f) => {
                        f.materials[i].density = v ?? 0.92;
                      })
                    }
                  />
                </td>
                <td>
                  <UnitNumberInput
                    unit="€ / kg"
                    label={'Preț ' + m.name + ' (materie primă)'}
                    disabled={locked}
                    value={m.eurKg}
                    onChange={(v) =>
                      editFlexSettings(edit, (f) => {
                        f.materials[i].eurKg = v;
                      })
                    }
                  />
                  {m.eurKg != null && fx ? (
                    <CalcValue
                      id="flex-material-lei"
                      explain={() => ({
                        title: 'Preț în lei · ' + m.name,
                        subtitle: 'Materie primă · ambalaje flexibile',
                        value: nf(m.eurKg * fx, 2) + ' lei / kg',
                        formula: 'lei / kg = preț € / kg × curs euro',
                        rows: [
                          {
                            label: 'Preț materie primă',
                            value: nf(m.eurKg, 3) + ' € / kg',
                            links: [
                              LINK.here(
                                'Prețul din tabel',
                                '[data-material="' + m.id + '"] input[aria-label^="Preț "]',
                              ),
                            ],
                          },
                          fxRow(state),
                        ],
                      })}
                    >
                      <small className="muted">{formatNumber(m.eurKg * fx, 2)} lei/kg</small>
                    </CalcValue>
                  ) : null}
                </td>
                <td>
                  <UsageToggle
                    count={count(m.id)}
                    open={open === m.id}
                    label={'Unde se folosește ' + m.name}
                    onClick={() => setOpen(open === m.id ? null : m.id)}
                  />
                </td>
                <td>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={'Șterge materialul ' + m.name}
                    disabled={
                      locked ||
                      count(m.id) > 0 ||
                      refs(m.id).length > 0 ||
                      usedBy(state, 'flexMaterial', m.id).length > 0 ||
                      fs.materials.length <= 1
                    }
                    title={
                      count(m.id)
                        ? 'Materialul este folosit (vezi „Folosit în”).'
                        : usedBy(state, 'flexMaterial', m.id).length
                          ? usedByTitle(usedBy(state, 'flexMaterial', m.id))
                          : refs(m.id).length
                            ? 'Materialul este referința de indexare pentru: ' +
                              refs(m.id)
                                .map((x) => x.label)
                                .join(', ')
                            : undefined
                    }
                    onClick={() =>
                      editFlexSettings(edit, (f) => {
                        f.materials.splice(i, 1);
                      })
                    }
                  >
                    <Trash2Icon size={14} />
                  </Button>
                </td>
              </tr>
              {open === m.id && (
                <tr className="usage-row">
                  <td colSpan={5}>
                    <UsagePanel
                      groups={[
                        ...flexUsageGroups(
                          usage[m.id],
                          clients[m.id],
                          go,
                          new Set((bought[m.id] || []).map((x) => x.id)),
                        ),
                        purchaseUsageGroup(state, 'flex:' + m.id, go, m.name),
                      ]}
                    />
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <Button
        size="sm"
        variant="outline"
        disabled={locked}
        onClick={() =>
          editFlexSettings(edit, (f) => {
            f.materials.push({ id: randomId(), name: 'Material nou', density: 0.92, eurKg: null });
          })
        }
      >
        <PlusIcon size={14} />
        Material
      </Button>
    </ExpenseZone>
  );
}

/** Valorile regulii de ambalare, pentru editor: modul (cutie / fără cutie / valoare fixă), cantitatea și unitatea. */
export function packingMode(pk, leiKg) {
  return pk ? (pk.unit === 'none' ? 'pallet' : 'box') : leiKg != null ? 'fixed' : 'box';
}

/** Costul paletului complet (palet + taxa pe lemn + stretch cu taxa), din prețurile comune de ambalare. */
export function palletLot(c) {
  let tax = c.packagingTax ?? 0;
  return (
    (c.palletPrice ?? 0) +
    (c.palletKg ?? 0) * tax +
    ((c.stretchGrams ?? 0) / 1e3) * ((c.stretchPriceKg ?? 0) + tax)
  );
}

/**
 * Regula de ambalare a unei familii sau a unui produs: cutie (câte bucăți / seturi / role / kg intră într-o cutie),
 * fără cutie (doar palet și stretch) sau, pentru cazuri speciale, o valoare fixă în lei/kg.
 */
export function PackingEditor({ value, leiKg, units, locked, label, onChange, allowInherit, inheritText }) {
  let mode = allowInherit && value == null && leiKg == null ? 'inherit' : packingMode(value, leiKg),
    unitList = [...new Set([...(units || ['kg']), 'kg', ...(value?.unit ? [value.unit] : [])])].filter(
      (u) => u !== 'none',
    );
  return (
    <div className="packing-editor">
      <NativeSelect
        label={'Ambalare ' + label}
        disabled={locked}
        value={mode}
        options={[
          ...(allowInherit ? [{ value: 'inherit', label: 'Ca familia: ' + inheritText }] : []),
          { value: 'box', label: 'Cutie' },
          { value: 'pallet', label: 'Fără cutie (doar palet + stretch)' },
          { value: 'fixed', label: 'Valoare fixă (lei / kg)' },
        ]}
        onChange={(m) =>
          onChange(
            m === 'inherit'
              ? { packing: null, leiKg: null }
              : m === 'box'
                ? {
                    packing: {
                      qty: value?.unit !== 'none' ? (value?.qty ?? null) : null,
                      unit: value?.unit && value.unit !== 'none' ? value.unit : unitList[0],
                    },
                    leiKg: null,
                  }
                : m === 'pallet'
                  ? { packing: { unit: 'none' }, leiKg: null }
                  : { packing: null, leiKg: leiKg ?? 0 },
          )
        }
      />
      {mode === 'box' && (
        <span className="packing-editor-box">
          <UnitNumberInput
            unit={(value?.unit || unitList[0]) + ' / cutie'}
            label={'Câte intră într-o cutie ' + label}
            disabled={locked}
            value={value?.qty ?? null}
            onChange={(v) =>
              onChange({ packing: { ...(value || { unit: unitList[0] }), qty: v }, leiKg: null })
            }
          />
          <NativeSelect
            label={'Unitatea din cutie ' + label}
            disabled={locked}
            value={value?.unit || unitList[0]}
            options={unitList.map((u) => ({ value: u, label: u }))}
            onChange={(u) => onChange({ packing: { ...(value || {}), unit: u }, leiKg: null })}
          />
        </span>
      )}
      {mode === 'fixed' && (
        <UnitNumberInput
          unit="lei / kg"
          label={'Ambalare fixă ' + label}
          disabled={locked}
          value={leiKg}
          onChange={(v) => onChange({ packing: null, leiKg: v ?? 0 })}
        />
      )}
    </div>
  );
}

export function FlexPackagingZone({ state, edit, locked }) {
  let fs = flexView(state),
    c = { ...state.config, ...state.expenseOverrides?.film },
    lot = palletLot(c),
    box = (fs.boxPrice ?? 0) + ((fs.boxGrams ?? 0) / 1e3) * (c.packagingTax ?? 0),
    // 2.24.0: cutia și paletul complet, cu legăturile spre tarifele din care se calculează
    ownTax = state.expenseOverrides?.film?.packagingTax != null,
    taxLink = LINK.expense('packaging', 'packagingTax', 'Taxa de ambalaj', ownTax ? 'film' : undefined),
    explainBox = () => ({
      title: 'Cutia de carton, cu taxa pe ambalaj',
      subtitle: 'Ambalaje flexibile · lei pe cutie',
      value: nf(box, 2) + ' lei / cutie',
      formula: 'Cutia = preț cutie + greutatea cutiei (kg) × taxa de ambalaj',
      rows: [
        {
          label: 'Preț cutie',
          value: nf(fs.boxPrice ?? 0, 2) + ' lei',
          links: [LINK.here('Cutie de carton', '[data-cost="flex-boxPrice"]')],
        },
        {
          label: 'Taxa pe carton',
          value: nf(((fs.boxGrams ?? 0) / 1e3) * (c.packagingTax ?? 0), 3) + ' lei',
          detail: nf(fs.boxGrams ?? 0, 0) + ' g × ' + nf(c.packagingTax ?? 0, 2) + ' lei/kg',
          links: [LINK.here('Greutate cutie', '[data-cost="flex-boxGrams"]'), taxLink],
        },
      ],
    }),
    lotRows = () =>
      palletLotRows(c).map((r) =>
        r.label === 'Taxa pe lemnul paletului' ? { ...r, links: [r.links[0], taxLink] } : r,
      ),
    explainLot = () => ({
      title: 'Paletul complet · ambalaje flexibile',
      subtitle: 'Palet, stretch și taxele pe ambalaj · tarifele comune din Ambalaje',
      value: nf(lot, 2) + ' lei / palet',
      formula: 'Paletul complet = palet + greutatea paletului × taxa + stretch × (preț stretch + taxa)',
      rows: lotRows(),
    }),
    field = (name, label, unit) => (
      <div className="expense-card" data-cost={'flex-' + name}>
        <Field label={label}>
          <UnitNumberInput
            unit={unit}
            label={label + ' (ambalaje flexibile)'}
            disabled={locked}
            value={fs[name] ?? null}
            onChange={(v) =>
              editFlexSettings(edit, (x) => {
                x[name] = v;
              })
            }
          />
        </Field>
      </div>
    );
  return (
    <ExpenseZone
      kind="flexible"
      title="Ambalare pentru ambalaje flexibile"
      hint="Ca la flacoanele PET: cutia de carton (preț + taxa pe ambalaj după greutate) se împarte la câte intră într-o cutie, iar paletul și stretch-ul la kilogramele de pe palet. Pe familie alegi câte bucăți, seturi, role sau kilograme intră într-o cutie; un produs poate avea excepția lui (din fișa produsului)."
    >
      <div className="expense-grid">
        {field('boxPrice', 'Cutie de carton', 'lei / cutie')}
        {field('boxGrams', 'Greutate cutie', 'g')}
      </div>
      <p className="subtle-note" data-flex-pallet-lot>
        {'Cutia, cu taxa pe ambalaj: '}
        <CalcValue id="flex-box" explain={explainBox}>
          {formatNumber(box, 2) + ' lei'}
        </CalcValue>
        {' · paletul complet (palet, stretch, taxe): '}
        <CalcValue id="flex-lot" explain={explainLot}>
          {formatNumber(lot, 2) + ' lei'}
        </CalcValue>
        {', împărțit la kilogramele de pe palet (Transport · cantități).'}
      </p>
      <table className="flex-table flex-packing-table">
        <thead>
          <tr>
            <th>Familie</th>
            <th>Ambalare</th>
            <th className="num">Palet</th>
          </tr>
        </thead>
        <tbody>
          {fs.families.map((f, i) => (
            <tr key={f.id} data-flex-packing={f.id}>
              <td>{f.name}</td>
              <td>
                <PackingEditor
                  value={f.packing ?? null}
                  leiKg={f.packagingLeiKg ?? null}
                  units={f.units}
                  locked={locked}
                  label={f.name}
                  onChange={({ packing, leiKg }) =>
                    editFlexSettings(edit, (x) => {
                      x.families[i].packing = packing;
                      x.families[i].packagingLeiKg = leiKg;
                    })
                  }
                />
              </td>
              <td className="num">
                <CalcValue
                  id="flex-pack-kg"
                  className={f.kgPerPallet > 0 ? '' : 'calc-missing'}
                  explain={() => ({
                    title: 'Palet și stretch pe kg · ' + f.name,
                    subtitle: 'Ambalaje flexibile · paletul complet împărțit la kilogramele de pe palet',
                    value: f.kgPerPallet > 0 ? nf(lot / f.kgPerPallet, 3) + ' lei / kg' : null,
                    formula: 'lei / kg = paletul complet ÷ kg pe palet',
                    rows: [
                      {
                        label: 'Paletul complet',
                        value: nf(lot, 2) + ' lei',
                        detail: 'palet, taxa pe lemn, stretch cu taxa',
                        links: [
                          LINK.packaging('palletPrice', 'Palet'),
                          LINK.packaging('stretchPriceKg', 'Stretch'),
                        ],
                      },
                      {
                        label: 'Kg pe palet',
                        value: f.kgPerPallet > 0 ? nf(f.kgPerPallet, 0) + ' kg' : 'de completat',
                        links: [LINK.flexPallet(f.id)],
                      },
                    ],
                    missing:
                      f.kgPerPallet > 0
                        ? []
                        : [{ label: 'Completează kilogramele de pe palet.', link: LINK.flexPallet(f.id) }],
                  })}
                >
                  {f.kgPerPallet > 0
                    ? formatNumber(f.kgPerPallet, 0) +
                      ' kg · ' +
                      formatNumber(lot / f.kgPerPallet, 3) +
                      ' lei/kg'
                    : 'kg pe palet de completat'}
                </CalcValue>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ExpenseZone>
  );
}

/** 2.16.1: part="rates" — prețul Pallex pe palet al flexibilelor; part="loads" — kilogramele pe palet. */
export function FlexTransportZone({ state, edit, locked, part = 'loads' }) {
  let fs = flexView(state),
    common = state.transportPolicy?.pallexPrice ?? null,
    price = fs.pallexPrice ?? common,
    products = (state.products || []).filter((p) => p.active && p.flex && p.flex.kgPerPallet != null);
  if (part === 'rates')
    return (
      <ExpenseZone
        kind="flexible"
        title="Pallex pentru ambalaje flexibile · preț pe palet"
        hint="Un palet costă la fel, oricât cântărește. Gol = prețul Pallex comun. Kilogramele pe palet sunt în Transport · cantități."
      >
        <div className="expense-grid">
          <div className="expense-card">
            <Field
              label="Preț Pallex pe palet (flexibile)"
              hint={
                fs.pallexPrice == null
                  ? 'Necompletat: se folosește prețul comun, ' + formatNumber(common ?? 0, 0) + ' lei/palet.'
                  : undefined
              }
            >
              <UnitNumberInput
                unit="lei / palet"
                label="Preț Pallex pe palet (flexibile)"
                disabled={locked}
                value={fs.pallexPrice ?? null}
                placeholder={common != null ? formatNumber(common, 0) + ' (comun)' : ''}
                onChange={(v) =>
                  editFlexSettings(edit, (x) => {
                    x.pallexPrice = v;
                  })
                }
              />
            </Field>
          </div>
        </div>
      </ExpenseZone>
    );
  return (
    <ExpenseZone
      kind="flexible"
      title="Ambalaje flexibile · kilograme pe palet (Pallex)"
      hint={
        'Ambalajele flexibile se livrează pe paleți, prin Pallex. Costul pe kilogram = prețul paletului (' +
        formatNumber(price ?? 0, 0) +
        ' lei, din Transport · costuri) ÷ kilogramele de pe palet.'
      }
    >
      <h4 className="flex-subtitle">Kilograme pe palet și costul pe kilogram</h4>
      <table className="flex-table flex-pallet-table">
        <thead>
          <tr>
            <th>Familie</th>
            <th>Kg pe palet</th>
            <th className="num">Transport pe kg (palet plin)</th>
            <th className="num">La 1.000 kg</th>
          </tr>
        </thead>
        <tbody>
          {fs.families.map((f, i) => {
            let kg = f.kgPerPallet,
              ok = kg > 0 && price != null,
              pallets = kg > 0 ? Math.ceil(1e3 / kg) : null,
              // 2.24.0: transportul pe kg duce la prețul paletului (flexibile sau comun) și la kg pe palet
              explain = (full) => () => ({
                title: (full ? 'Transport pe kg (palet plin) · ' : 'Transport la 1.000 kg · ') + f.name,
                subtitle: 'Ambalaje flexibile · Pallex',
                value: ok ? nf(full ? price / kg : (price * pallets) / 1e3, 3) + ' lei / kg' : null,
                formula: full
                  ? 'lei / kg = preț Pallex pe palet ÷ kg pe palet'
                  : 'lei / kg = preț pe palet × paleți pentru 1.000 kg (rotunjit în sus) ÷ 1.000',
                rows: [
                  {
                    label: 'Preț Pallex pe palet',
                    value: price == null ? 'de completat' : nf(price, 0) + ' lei',
                    detail:
                      fs.pallexPrice == null
                        ? 'prețul comun (flexibilele nu au preț propriu)'
                        : 'preț propriu flexibile',
                    links: [
                      fs.pallexPrice == null ? LINK.pallex() : LINK.flexPallex(),
                      fs.pallexPrice == null && LINK.flexPallex(),
                    ],
                  },
                  {
                    label: 'Kg pe palet',
                    value: kg > 0 ? nf(kg, 0) + ' kg' : 'de completat',
                    links: [LINK.here('Kg pe palet · ' + f.name, '[data-flex-pallet="' + f.id + '"]')],
                  },
                  !full && pallets && { label: 'Paleți pentru 1.000 kg', value: String(pallets) },
                ],
                missing: [
                  !(kg > 0) && {
                    label: 'Completează kilogramele de pe palet.',
                    link: LINK.here('Kg pe palet · ' + f.name, '[data-flex-pallet="' + f.id + '"]'),
                  },
                  price == null && { label: 'Completează prețul Pallex pe palet.', link: LINK.pallex() },
                ],
              });
            return (
              <tr key={f.id} data-flex-pallet={f.id}>
                <td>{f.name}</td>
                <td>
                  <UnitNumberInput
                    unit="kg / palet"
                    label={'Kilograme pe palet ' + f.name}
                    disabled={locked}
                    value={kg}
                    onChange={(v) =>
                      editFlexSettings(edit, (x) => {
                        x.families[i].kgPerPallet = v;
                      })
                    }
                  />
                </td>
                <td className="num">
                  <CalcValue id="flex-freight-kg" explain={explain(true)}>
                    {ok ? formatNumber(price / kg, 3) + ' lei/kg' : '—'}
                  </CalcValue>
                </td>
                <td className="num">
                  <CalcValue id="flex-freight-1000" explain={explain(false)}>
                    {ok
                      ? Math.ceil(1e3 / kg) +
                        ' paleți · ' +
                        formatNumber((price * Math.ceil(1e3 / kg)) / 1e3, 3) +
                        ' lei/kg'
                      : '—'}
                  </CalcValue>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {products.length > 0 && (
        <p className="subtle-note">
          {'Produse cu kilograme pe palet proprii: '}
          {products.map((p) => p.name + ' (' + formatNumber(p.flex.kgPerPallet, 0) + ' kg)').join(', ')}.
        </p>
      )}
      <p className="subtle-note">
        În oferte, paleții se rotunjesc în sus la cantitatea ofertată (ex. 1.000 kg la 400 kg/palet = 3
        paleți). În listele generale de prețuri transportul se calculează pe palet plin. Orice variantă de
        transport inclus (Camion, TIR, Pallex, „Livrare ELECTRIC” din portal) folosește la flexibile acest
        calcul.
      </p>
    </ExpenseZone>
  );
}

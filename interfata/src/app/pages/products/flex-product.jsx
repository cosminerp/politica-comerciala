import '../closures.css';
import { CheckboxField, Field, NativeSelect, UnitNumberInput } from '../../components/ui/form-controls';
import { Button } from '../../components/ui/button-dialog';
import { formatNumber } from '../../lib/format';
import {
  FLEX_FAMILY,
  flexGeometry,
  flexEffectiveConfig,
  flexKgBases,
  flexPackingText,
  flexUnits,
  flexStepApplies,
} from '../../engine/flex';
import { baseCostPrice } from '../../engine/pricing';
import { randomId } from '../SalesWizard';
import { PackingEditor, editFlexSettings, flexView, seedFlexSettings } from '../flex-settings';
import { FlexConfigFields, FlexWeights } from '../flex-ui';
import { RouteEditor } from '../FlexiblePage';
import { MaterialLinks } from '../material-usage';
import { focusTo } from '../../lib/focus';
import { PurchaseBlock } from '../purchase/PurchaseDialog';
import { SourcingToggle } from '../purchase/purchase-ui';
import { isPurchased } from '../../engine/purchase';
import { CalcValue } from '../../components/CalcValue';
import { LINK, nf } from '../../lib/calc-explain';

// Produsele flexibile din catalog: configurația reperului, regulile preluate din familie și excepțiile lui.

export var isFlexProduct = (p) => !!p && p.family === FLEX_FAMILY && !!p.flex;

export function newFlexProduct(state, familyId) {
  let fs = state.flexSettings || seedFlexSettings(state),
    fam =
      fs.families.find((f) => f.id === familyId && f.active !== false) ||
      fs.families.find((f) => f.active !== false) ||
      fs.families[0],
    // 2.22.0: dacă familia are o politică de preț pe kg (produs la kilogram), reperul nou își ia prețul pe kg de acolo.
    base = kgBaseFor(state, fam.id, false, fam.defaults?.recipeId ?? null);
  return {
    id: randomId(),
    name: fam.name + ' nou',
    family: FLEX_FAMILY,
    unit: 'kg',
    neck: '',
    grams: null,
    volumeMl: null,
    preformId: null,
    capId: null,
    model: null,
    formula: '',
    machine: '',
    machineId: null,
    hourlyOutput: null,
    energyKw: null,
    operators: null,
    packUnits: null,
    trayUnits: null,
    unitsPerPallet: null,
    truckUnits: null,
    packaging: 'manual',
    packagingFlags: { bag: false, tray: false, stretch: false, pallet: false },
    packagingCost: 0,
    acquisition: null,
    materialEurKg: null,
    retailCap: 0,
    retailHandle: 0,
    includePallet: false,
    active: true,
    reviewed: true,
    note: '',
    markup: {},
    productionMode: 'fixed',
    flexCategoryId: fam.id,
    flex: {
      familyId: fam.id,
      ...structuredClone(fam.defaults),
      printed: false,
      colors: null,
      madeToOrder: true,
      ...(base ? baseBlend(base) : {}),
    },
  };
}

/** Produsul la kilogram potrivit unui reper (aceeași familie și imprimare; întâi cel cu aceeași rețetă). */
export function kgBaseFor(state, familyId, printed, recipeId) {
  let list = flexKgBases(state, familyId, !!printed);
  return list.find((b) => recipeId && b.flex.recipeId === recipeId) || list[0] || null;
}

/** Reperul cu preț din produsul la kg ia amestecul acestuia (gramajul și specificația folosesc același material). */
export function baseBlend(b) {
  return {
    priceFromId: b.id,
    materials: structuredClone(b.flex.materials),
    recipeId: b.flex.recipeId ?? null,
  };
}

/** Rezumatul traseului (doar afișare): pașii care se aplică acestui reper, cu utilaj și productivitate. */
export function flexRouteSummary(state, p) {
  let fs = flexView(state),
    fam = fs.families.find((f) => f.id === p.flex.familyId),
    route = p.flex.route?.length ? p.flex.route : fam?.route || [];
  return route
    .filter((s) => flexStepApplies(s, !!p.flex.printed))
    .map((s) => {
      let m = (state.machines || []).find((x) => x.id === s.machineId);
      return {
        name: s.name,
        machine: m ? m.code || m.name : null,
        rate:
          s.rate == null
            ? null
            : formatNumber(s.rate, s.rate % 1 ? 1 : 0) + ' ' + s.rateUnit.replace('/h', '/oră'),
      };
    });
}

function editFlex(edit, id, fn) {
  editFlexSettings(edit, (_, s) => {
    let p = s.products.find((x) => x.id === id);
    p && fn(p, s);
  });
}

/** Fișa produsului flexibil (în dialogul din Produse). */
export function FlexProductFields({ state, edit, locked, p, go }) {
  let fs = flexView(state),
    fam = fs.families.find((f) => f.id === p.flex.familyId) || fs.families[0],
    ownRoute = !!p.flex.route?.length,
    bought = isPurchased(state, p),
    // 2.22.0: produsul la kilogram din care reperul își ia prețul pe kg (amestecul lui se folosește la gramaj).
    base = p.flex.priceFromId
      ? (state.products || []).find((x) => x.id === p.flex.priceFromId) || null
      : null,
    cfg = base?.flex
      ? { ...p.flex, materials: base.flex.materials, recipeId: base.flex.recipeId ?? null }
      : p.flex,
    bases = flexKgBases(state, fam.id, !!p.flex.printed).filter((b) => b.id !== p.id),
    // Produsul la kg folosit de repere: familia lui rămâne aceeași (reperele sunt în aceeași familie).
    variants = (state.products || []).filter((x) => x.flex?.priceFromId === p.id),
    patch = (v) =>
      editFlex(edit, p.id, (x, s) => {
        Object.assign(x.flex, v);
        // Produsul la kg își schimbă amestecul: reperele care își iau prețul din el îl urmează.
        if ('materials' in v || 'recipeId' in v)
          for (let y of s.products || [])
            y.flex?.priceFromId === x.id &&
              ((y.flex.materials = structuredClone(x.flex.materials)),
              (y.flex.recipeId = x.flex.recipeId ?? null),
              (y.reviewed = false));
        // Reperul trece la imprimat / neimprimat: produsul la kg potrivit (aceeași rețetă), dacă există.
        if ('printed' in v && x.flex.priceFromId) {
          let b = (s.products || []).find((y) => y.id === x.flex.priceFromId);
          if (b?.flex && !!b.flex.printed !== !!x.flex.printed) {
            let nb = kgBaseFor(s, x.flex.familyId, x.flex.printed, b.flex.recipeId ?? null);
            nb ? Object.assign(x.flex, baseBlend(nb)) : (x.flex.priceFromId = null);
          }
        }
      });
  return (
    <>
      <section className="form-section">
        <h3>Cum obținem produsul</h3>
        <SourcingToggle state={state} edit={edit} locked={locked} p={p} />
        {bought && (
          <>
            <PurchaseBlock state={state} edit={edit} locked={locked} p={p} go={go} />
            <p className="help-text">
              Produs cumpărat: costul este prețul de achiziție (pe kg, bucată, 1.000 buc, set sau rolă,
              convertit prin gramajul calculat mai jos). Dimensiunile rămân pentru gramaj, desen,
              specificație, minim și transport; traseul de producție nu se folosește.
            </p>
          </>
        )}
      </section>
      <section className="form-section" data-flex-config>
        <h3>Familia și configurația</h3>
        <div className="flex-config-grid">
          <Field label="Familia flexibilă">
            <NativeSelect
              label="Familia flexibilă"
              disabled={locked || variants.length > 0}
              value={fam.id}
              options={fs.families.map((f) => ({ value: f.id, label: f.name }))}
              onChange={(v) =>
                editFlex(edit, p.id, (x, s) => {
                  let nf = s.flexSettings.families.find((f) => f.id === v);
                  x.name === fam.name + ' nou' && (x.name = nf.name + ' nou');
                  x.flexCategoryId = v;
                  x.flex.familyId = v;
                  // Produsul la kg este pe familie: în altă familie, reperul își calculează prețul (sau ia politica ei).
                  if (x.flex.priceFromId) {
                    let nb = kgBaseFor(s, v, x.flex.printed, x.flex.recipeId ?? null);
                    nb ? Object.assign(x.flex, baseBlend(nb)) : (x.flex.priceFromId = null);
                  }
                  nf.geometry !== fam.geometry && Object.assign(x.flex, structuredClone(nf.defaults));
                  nf.printable === false && ((x.flex.printed = false), (x.flex.colors = null));
                })
              }
            />
          </Field>
          {!p.flex.perKg && (
            <PriceFromField
              state={state}
              p={p}
              base={base}
              bases={bases}
              locked={locked}
              go={go}
              onChange={patch}
            />
          )}
        </div>
        <FlexConfigFields
          fs={fs}
          fam={fam}
          cfg={cfg}
          locked={locked}
          onChange={patch}
          kgMode
          priceBase={base}
        />
        <MaterialLinks
          materials={fs.materials}
          list={cfg.materials}
          fx={state.config?.fx}
          go={go}
          recipe={(fs.recipes || []).find((r) => r.id === cfg.recipeId)}
          onRecipe={() => focusTo(go, 'flexible', { view: 'recipes', recipeId: cfg.recipeId })}
        />
        <FlexWeights fs={fs} fam={fam} cfg={cfg} product={p} />
        {p.flex.perKg && <KgVariants state={state} p={p} go={go} />}
      </section>
      <section className="form-section">
        <h3>Reguli preluate din familie</h3>
        <div className="flex-checks">
          <CheckboxField
            disabled={locked}
            checked={p.flex.madeToOrder !== false}
            onChange={(v) => patch({ madeToOrder: v })}
          >
            Fabricat la comandă (se aplică minimul de fabricație)
          </CheckboxField>
          <CheckboxField
            disabled={locked}
            checked={!!p.flex.minimum}
            onChange={(v) =>
              patch({
                minimum: v
                  ? {
                      ...((p.flex.printed ? fam.minimums?.printed : fam.minimums?.unprinted) || {
                        qty: 0,
                        unit: 'kg',
                      }),
                    }
                  : null,
              })
            }
          >
            Minim propriu
          </CheckboxField>
          {!bought && !base && (
            <CheckboxField
              disabled={locked}
              checked={p.flex.packagingLeiKg != null || p.flex.packing != null}
              onChange={(v) =>
                // 2.16.0: excepția produsului pornește de la regula familiei (cutie / fără cutie / valoare fixă).
                patch(
                  v
                    ? fam.packing
                      ? { packing: structuredClone(fam.packing), packagingLeiKg: null }
                      : { packing: null, packagingLeiKg: fam.packagingLeiKg ?? 0 }
                    : { packing: null, packagingLeiKg: null },
                )
              }
            >
              {'Ambalare proprie (familia: ' + flexPackingText(fam.packing, fam.packagingLeiKg) + ')'}
            </CheckboxField>
          )}
          <CheckboxField
            disabled={locked}
            checked={p.flex.kgPerPallet != null}
            onChange={(v) => patch({ kgPerPallet: v ? (fam.kgPerPallet ?? 500) : null })}
          >
            Kg pe palet proprii (Pallex)
          </CheckboxField>
          {!bought && !base && (
            <CheckboxField
              disabled={locked}
              checked={ownRoute}
              onChange={(v) => patch({ route: v ? structuredClone(fam.route) : null })}
            >
              Traseu propriu
            </CheckboxField>
          )}
        </div>
        <div className="flex-config-grid">
          {p.flex.minimum && (
            <Field label="Minim propriu">
              <div className="rate-pair">
                <UnitNumberInput
                  unit=""
                  label="Minim propriu"
                  disabled={locked}
                  value={p.flex.minimum.qty}
                  onChange={(q) => patch({ minimum: { ...p.flex.minimum, qty: q ?? 0 } })}
                />
                <NativeSelect
                  label="Unitatea minimului propriu"
                  disabled={locked}
                  value={p.flex.minimum.unit}
                  options={[
                    { value: 'kg', label: 'kg / reper' },
                    { value: 'buc', label: 'bucăți / reper' },
                  ]}
                  onChange={(u) => patch({ minimum: { ...p.flex.minimum, unit: u } })}
                />
              </div>
            </Field>
          )}
          {!bought && !base && (p.flex.packagingLeiKg != null || p.flex.packing != null) && (
            <Field label="Ambalare proprie">
              <PackingEditor
                value={p.flex.packing ?? null}
                leiKg={p.flex.packagingLeiKg ?? null}
                units={fam.units}
                locked={locked}
                label="proprie"
                onChange={({ packing, leiKg }) => patch({ packing, packagingLeiKg: leiKg })}
              />
            </Field>
          )}
          {p.flex.kgPerPallet != null && (
            <Field label="Kg pe palet proprii">
              <UnitNumberInput
                unit="kg / palet"
                label="Kg pe palet proprii"
                disabled={locked}
                value={p.flex.kgPerPallet}
                onChange={(v) => patch({ kgPerPallet: v && v > 0 ? v : 1 })}
              />
            </Field>
          )}
        </div>
        <PalletNote state={state} fam={fam} p={p} />
        {base ? (
          <p className="help-text" data-price-from-note>
            {'Prețul pe kg vine din produsul la kilogram „' +
              base.name +
              '” (rețeta, traseul de utilaje, rebutul și '}
            {
              'ambalarea lui). Reperul adaugă doar greutatea: preț pe bucată / rolă = preț pe kg × kg pe bucată / rolă.'
            }
          </p>
        ) : bought ? null : ownRoute ? (
          <RouteEditor
            go={go}
            state={state}
            route={p.flex.route}
            locked={locked}
            printable={fam.printable !== false}
            onChange={(r) => patch({ route: r })}
          />
        ) : (
          <p className="help-text">
            {'Traseul familiei: '}
            {flexRouteSummary(state, p)
              .map((s) => s.name + (s.machine ? ' (' + s.machine + (s.rate ? ', ' + s.rate : '') + ')' : ''))
              .join(' → ') || 'de completat în Ambalaje flexibile'}
            .
          </p>
        )}
      </section>
    </>
  );
}

/** Prețul de fabrică exprimat în unitățile de ofertare (kg, buc, set, rolă). */
export function FlexUnitPrices({ state, p }) {
  let fs = flexView(state),
    fam = fs.families.find((f) => f.id === p.flex.familyId),
    r = baseCostPrice(state, p, undefined),
    geo = null;
  try {
    geo = fam && flexGeometry(fs, fam, flexEffectiveConfig(state, p));
  } catch {}
  if (!r.ok || !geo) return null;
  return (
    <div className="flex-unit-prices">
      <h4>Fabrică pe unitate</h4>
      {flexUnits(fam, geo).map((u) => (
        <span key={u}>
          <small>lei / {u}</small>
          {/* 2.24.0: prețul pe unitate = prețul de fabrică pe kg × kilogramele unității */}
          <CalcValue
            id={'flex-unit-' + u}
            explain={() => ({
              title: 'Fabrică pe ' + u + ' · ' + p.name,
              subtitle: 'Prețul de fabrică pe kg, exprimat în unitatea de ofertare',
              value: nf(r.net * geo.kgPer[u], u === 'kg' ? 4 : 5) + ' lei / ' + u,
              formula:
                u === 'kg'
                  ? 'Prețul de fabrică pe kg'
                  : 'lei / ' + u + ' = preț fabrică pe kg × kg într-o ' + u,
              rows: [
                {
                  label: 'Preț fabrică pe kg',
                  value: nf(r.net, 4) + ' lei / kg',
                  detail: r.priceFrom
                    ? 'din produsul la kilogram „' + r.priceFrom.name + '”'
                    : 'defalcarea de mai sus (clic pe fiecare cheltuială)',
                  links: [
                    r.priceFrom
                      ? LINK.product(r.priceFrom.id, 'Produsul la kg')
                      : LINK.here('Defalcarea prețului de fabrică', '.factory-detail-heading'),
                  ],
                },
                u !== 'kg' && {
                  label: 'Kg într-o ' + u,
                  value: nf(geo.kgPer[u], 6) + ' kg',
                  detail: 'din dimensiuni, grosime și densitatea amestecului',
                  links: [LINK.here('Dimensiunile produsului', '[data-flex-config]')],
                },
              ],
            })}
          >
            <b>{formatNumber(r.net * geo.kgPer[u], u === 'kg' ? 4 : 5)}</b>
          </CalcValue>
        </span>
      ))}
      <p className="muted">
        {r.priceFrom
          ? 'Prețul pe kg din produsul la kilogram „' +
            r.priceFrom.name +
            '” (referință: 1.000 kg pe comandă).'
          : 'Calculul se face pe kilogram (referință: 1.000 kg pe comandă).'}
      </p>
    </div>
  );
}

/** Produs flexibil vechi (fără configurație): îl trecem pe kilogram, cu familia lui. */
export function FlexConvertButton({ state, edit, locked, p }) {
  return (
    <Button
      variant="outline"
      disabled={locked}
      onClick={() =>
        editFlexSettings(edit, (fs, s) => {
          let x = s.products.find((y) => y.id === p.id),
            fam = fs.families.find((f) => f.id === x.flexCategoryId) || fs.families[0];
          ((x.unit = 'kg'),
            (x.flexCategoryId = fam.id),
            (x.flex = {
              familyId: fam.id,
              ...structuredClone(fam.defaults),
              printed: false,
              colors: null,
              madeToOrder: true,
            }));
        })
      }
    >
      Configurează pe kilogram (familie, dimensiuni, traseu)
    </Button>
  );
}

/**
 * 2.22.0 · De unde vine prețul pe kg al reperului: calculat pe reper (traseul și regulile lui) sau din produsul la
 * kilogram al familiei (politica de preț pe kg); reperul dă doar greutatea bucății / rolei.
 */
function PriceFromField({ state, p, base, bases, locked, go, onChange }) {
  let list = base && !bases.includes(base) ? [base, ...bases] : bases;
  if (!list.length)
    return (
      <p className="flex-kg-note">
        Politica pe kilogram: fă în această familie un produs „La kilogram” (rețetă + utilaje, fără
        dimensiuni); reperele cu dimensiuni își pot lua apoi prețul pe kg din el.
      </p>
    );
  return (
    <div className="flex-price-from">
      <Field label="Prețul pe kilogram">
        <NativeSelect
          label="Prețul pe kilogram"
          disabled={locked}
          value={p.flex.priceFromId || ''}
          options={[
            { value: '', label: 'Calculat pe reper (traseul lui)' },
            ...list.map((b) => ({
              value: b.id,
              label: 'Din produsul la kg: ' + b.name + (bases.includes(b) ? '' : ' · nepotrivit'),
            })),
          ]}
          onChange={(v) => {
            let b = list.find((x) => x.id === v);
            onChange(b ? baseBlend(b) : { priceFromId: null });
          }}
        />
      </Field>
      {base && go && (
        <button
          type="button"
          className="mg-link"
          data-price-from={base.id}
          onClick={() => focusTo(go, 'costs', { productId: base.id })}
        >
          Deschide produsul la kg „{base.name}” →
        </button>
      )}
    </div>
  );
}

/** Reperele cu dimensiuni care își iau prețul pe kg din acest produs la kilogram (trasabilitate). */
function KgVariants({ state, p, go }) {
  let list = (state.products || []).filter((x) => x.flex?.priceFromId === p.id);
  return (
    <p className="help-text" data-kg-variants={list.length}>
      {list.length
        ? 'Își iau prețul pe kg de aici (familia și imprimarea rămân aceleași cu ale lor): '
        : 'Niciun reper cu dimensiuni nu își ia încă prețul pe kg de aici (se alege în fișa reperului sau la ofertare).'}
      {list.map((x, i) => (
        <span key={x.id}>
          {i > 0 && ', '}
          {go ? (
            <button
              type="button"
              className="mg-link"
              onClick={() => focusTo(go, 'costs', { productId: x.id })}
            >
              {x.name}
            </button>
          ) : (
            x.name
          )}
        </span>
      ))}
    </p>
  );
}

/** Transportul Pallex al produsului: kg pe palet (proprii sau din familie) și costul pe kilogram. */
function PalletNote({ state, fam, p }) {
  let fs = state.flexSettings,
    kg = p.flex.kgPerPallet ?? fam.kgPerPallet,
    price = fs?.pallexPrice ?? state.transportPolicy?.pallexPrice;
  if (!(kg > 0) || price == null) return null;
  return (
    <p className="help-text">
      {'Transport Pallex: '}
      {formatNumber(kg, 0)}
      {' kg pe palet' + (p.flex.kgPerPallet == null ? ' (din familie)' : '') + ' × '}
      {formatNumber(price, 0)}
      {' lei/palet = '}
      <CalcValue
        id="flex-product-pallex"
        explain={() => ({
          title: 'Transport Pallex pe kg · ' + p.name,
          subtitle: 'Palet plin · ambalaje flexibile',
          value: nf(price / kg, 3) + ' lei / kg',
          formula: 'lei / kg = preț Pallex pe palet ÷ kg pe palet',
          rows: [
            {
              label: 'Preț Pallex pe palet',
              value: nf(price, 0) + ' lei',
              detail: fs?.pallexPrice == null ? 'prețul comun' : 'preț propriu flexibile',
              links: [fs?.pallexPrice == null ? LINK.pallex() : LINK.flexPallex()],
            },
            {
              label: 'Kg pe palet',
              value: nf(kg, 0) + ' kg',
              detail: p.flex.kgPerPallet == null ? 'din familie' : 'proprii produsului',
              links: [
                p.flex.kgPerPallet == null
                  ? LINK.flexPallet(fam.id, 'Kg pe palet · familia ' + fam.name)
                  : LINK.field('Kg pe palet proprii', 'Kg pe palet proprii'),
              ],
            },
          ],
        })}
      >
        <b>{formatNumber(price / kg, 3)} lei/kg</b>
      </CalcValue>
      {' pe palet plin; la 1.000 kg: '}
      {Math.ceil(1e3 / kg)}
      {' paleți.'}
    </p>
  );
}

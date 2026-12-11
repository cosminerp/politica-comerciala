import * as React from 'react';
import './closures.css';
import { CopyIcon, PlusIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { CheckboxField, Input, MultiSelectFilter } from '../components/ui/form-controls';
import { familyNames, formatNumber, sectionNames } from '../lib/format';
import { flexBlend, flexBlendPrice } from '../engine/flex';
import { editFlexSettings, flexView } from './flex-settings';
import { MaterialsEditor } from './flex-ui';
import { randomId } from './SalesWizard';
import { MaterialLinks, UsagePanel, UsageToggle } from './material-usage';
import { flash, focusTo } from '../lib/focus';
import { usedBy, usedByTitle } from '../engine/integrity';
import { RECIPE_SECTIONS, productRecipeId } from '../engine/recipes';
import { CLOSURE_FAMILIES } from '../engine/closures';
import { CalcValue } from '../components/CalcValue';
import { LINK, fxRow, nf } from '../lib/calc-explain';

/** 2.24.0 · Prețul amestecului: procentul × prețul fiecărei materii prime, cu legături spre materii și curs. */
export function explainBlend(state, fs, name, materials, recipeSel) {
  let fx = state.config?.fx,
    price = null,
    error = '';
  try {
    price = flexBlendPrice(fs, materials);
  } catch (e) {
    error = e.message;
  }
  return {
    title: 'Prețul amestecului · ' + name,
    subtitle: 'Rețetă de materii prime · € / kg și lei / kg',
    value:
      price == null ? null : nf(price, 3) + ' € / kg' + (fx ? ' · ' + nf(price * fx, 2) + ' lei / kg' : ''),
    formula: 'Preț amestec = Σ (procent × preț € / kg al materiei prime); în lei: × curs euro',
    rows: [
      ...materials.map((m) => {
        let d = (fs.materials || []).find((x) => x.id === m.materialId);
        return {
          label: (d?.name || 'materie primă ștearsă') + ' · ' + nf(m.pct * 100, 1) + '%',
          value: d?.eurKg != null ? nf(m.pct * d.eurKg, 4) + ' € / kg' : 'preț de completat',
          detail: d?.eurKg != null ? nf(m.pct * 100, 1) + '% × ' + nf(d.eurKg, 3) + ' € / kg' : '',
          links: [
            d && {
              label: 'Prețul ' + d.name,
              page: 'expenses',
              target: { tab: 'materials', kind: 'flex', materialId: d.id },
            },
            recipeSel && LINK.here('Procentele rețetei', recipeSel),
          ],
        };
      }),
      fxRow(state, !!fx),
    ],
    missing: error
      ? [
          {
            label: error,
            link: (() => {
              let d = (fs.materials || []).find((x) => error.includes(x.name));
              return (
                d && {
                  label: 'Prețul ' + d.name,
                  page: 'expenses',
                  target: { tab: 'materials', kind: 'flex', materialId: d.id },
                }
              );
            })(),
          },
        ]
      : [],
  };
}

// Rețete de materii prime: amestecuri procentuale cu nume (ex. „rLDPE Negru”, „PE suflare natur”), din lista comună de
// materii prime. 2.16.0: aceleași rețete se folosesc la Ambalaje flexibile, Flacoane PE/PP și Injecție; fiecare rețetă
// poate fi limitată la anumite secții (gol = toate). La flexibile, rețeta se copiază în produs (sursa amestecului);
// la PE/PP și Injecție produsul trimite direct la rețetă, deci orice modificare se vede imediat în preț.

/** Copiază amestecul rețetei în produsele și familiile care o folosesc (după orice modificare a rețetei). */
export function syncRecipe(fs, s, id) {
  let r = (fs.recipes || []).find((x) => x.id === id);
  for (let p of s.products || [])
    if (p.flex?.recipeId === id)
      r
        ? ((p.flex.materials = structuredClone(r.materials)), (p.reviewed = false))
        : (p.flex.recipeId = null);
  for (let f of fs.families)
    if (f.defaults?.recipeId === id)
      r ? (f.defaults.materials = structuredClone(r.materials)) : (f.defaults.recipeId = null);
}

function blendInfo(fs, materials, fx) {
  let density = null,
    price = null;
  try {
    density = flexBlend(fs, materials).density;
  } catch {}
  try {
    price = flexBlendPrice(fs, materials);
  } catch {}
  return { density, price, lei: price != null && fx ? price * fx : null };
}

var SECTION_OPTIONS = () => RECIPE_SECTIONS.map((k) => ({ value: k, label: sectionNames[k] }));

/** Produsele care folosesc rețeta (flexibile, injecție, PE/PP — și cele care o preiau de la familie). */
function recipeProducts(state, id) {
  return (state.products || []).filter(
    (p) =>
      (p.flex
        ? p.flex.recipeId
        : CLOSURE_FAMILIES.includes(p.family)
          ? p.recipeId
          : productRecipeId(state, p)) === id,
  );
}

export function RecipesPanel({ state, edit, locked, go, focus }) {
  let [open, setOpen] = React.useState(null),
    fs = flexView(state),
    recipes = fs.recipes || [],
    fx = state.config?.fx,
    used = Object.fromEntries(
      recipes.map((r) => [
        r.id,
        recipeProducts(state, r.id).length +
          Object.values(state.categories || {}).filter((c) => c.recipeId === r.id).length,
      ]),
    ),
    up = (id, fn) =>
      editFlexSettings(edit, (x, s) => {
        x.recipes ??= [];
        let r = x.recipes.find((y) => y.id === id);
        r && (fn(r), syncRecipe(x, s, id));
      });
  React.useEffect(() => {
    focus?.kind === 'recipe' &&
      focus.recipeId &&
      (setOpen(focus.recipeId), flash('[data-recipe="' + focus.recipeId + '"]'));
  }, [focus]);
  return (
    <section className="flex-recipes">
      <div className="flex-recipes-head">
        <div className="flex-recipes-actions">
          <Button
            size="sm"
            disabled={locked}
            onClick={() =>
              editFlexSettings(edit, (x) => {
                (x.recipes ??= []).push({
                  id: randomId(),
                  name: 'Rețetă nouă',
                  materials: [
                    { materialId: x.materials[0].id, pct: 0.5 },
                    { materialId: (x.materials[1] || x.materials[0]).id, pct: 0.5 },
                  ],
                  families: [],
                  sections: [],
                  active: true,
                });
              })
            }
          >
            <PlusIcon size={13} />
            Rețetă
          </Button>
        </div>
      </div>
      {!recipes.length ? (
        <p className="muted">Nicio rețetă încă.</p>
      ) : (
        <table className="flex-table flex-recipes-table">
          <thead>
            <tr>
              <th>Rețeta (apare în ofertă)</th>
              <th>Materii prime</th>
              <th>Se folosește la</th>
              <th className="num">Amestec</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {recipes.map((r) => {
              let info = blendInfo(fs, r.materials, fx);
              return (
                <React.Fragment key={r.id}>
                  <tr data-recipe={r.id} className={r.active === false ? 'recipe-off' : undefined}>
                    <td>
                      <Input
                        aria-label={'Denumirea rețetei ' + r.name}
                        disabled={locked}
                        value={r.name}
                        maxLength={120}
                        onChange={(e) => up(r.id, (x) => (x.name = e.target.value))}
                      />
                      <UsageToggle
                        count={used[r.id]}
                        open={open === r.id}
                        label={'Produsele și materiile prime ale rețetei ' + r.name}
                        zero="Fără produse"
                        clickable
                        onClick={() => setOpen(open === r.id ? null : r.id)}
                      />
                    </td>
                    <td>
                      <MaterialsEditor
                        materials={fs.materials}
                        value={r.materials}
                        locked={locked}
                        label={'Materie primă ' + r.name}
                        onChange={(v) => up(r.id, (x) => (x.materials = v))}
                      />
                    </td>
                    <td>
                      <MultiSelectFilter
                        label="Secții"
                        values={r.sections || []}
                        emptyLabel="Toate secțiile"
                        names
                        options={SECTION_OPTIONS()}
                        onChange={(v) => !locked && up(r.id, (x) => (x.sections = v))}
                      />
                      {(!r.sections?.length || r.sections.includes('film')) && (
                        <>
                          <MultiSelectFilter
                            label="Familii flexibile"
                            values={r.families || []}
                            emptyLabel="toate"
                            names
                            options={fs.families.map((f) => ({ value: f.id, label: f.name }))}
                            onChange={(v) => !locked && up(r.id, (x) => (x.families = v))}
                          />
                        </>
                      )}
                    </td>
                    <td className="num">
                      <b>{info.density != null ? formatNumber(info.density, 3) + ' g/cm³' : '—'}</b>
                      <CalcValue
                        id="recipe-price"
                        explain={() =>
                          explainBlend(state, fs, r.name, r.materials, '[data-recipe="' + r.id + '"]')
                        }
                      >
                        <small className="muted">
                          {info.price != null
                            ? formatNumber(info.price, 3) +
                              ' €/kg' +
                              (info.lei != null ? ' · ' + formatNumber(info.lei, 2) + ' lei/kg' : '')
                            : 'preț de completat'}
                        </small>
                      </CalcValue>
                    </td>
                    <td>
                      <div className="flex-recipe-row-actions">
                        <CheckboxField
                          disabled={locked}
                          checked={r.active !== false}
                          onChange={(v) => up(r.id, (x) => (x.active = v))}
                        >
                          Activă
                        </CheckboxField>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={'Copiază rețeta ' + r.name}
                          title="Copiază rețeta (aceleași materii prime, secții și familii)"
                          disabled={locked}
                          onClick={() => {
                            let id = randomId();
                            editFlexSettings(edit, (x) => {
                              let list = (x.recipes ??= []),
                                at = list.findIndex((y) => y.id === r.id),
                                base = r.name.replace(/\s*\(copie( \d+)?\)$/, ''),
                                names = new Set(list.map((y) => y.name)),
                                n = 1,
                                name = base + ' (copie)';
                              while (names.has(name)) name = base + ' (copie ' + ++n + ')';
                              // 2.18.0: copia pornește identică (amestec, secții, familii) și apare sub original.
                              list.splice(at + 1, 0, { ...structuredClone(list[at]), id, name });
                            });
                            (setOpen(null), flash('[data-recipe="' + id + '"]'));
                          }}
                        >
                          <CopyIcon size={14} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={'Șterge rețeta ' + r.name}
                          // 2.15.0: rețeta folosită de produse nu se șterge (le schimbi întâi rețeta).
                          disabled={locked || usedBy(state, 'recipe', r.id).length > 0}
                          title={usedByTitle(usedBy(state, 'recipe', r.id))}
                          onClick={() =>
                            editFlexSettings(edit, (x, s) => {
                              x.recipes = (x.recipes || []).filter((y) => y.id !== r.id);
                              syncRecipe(x, s, r.id);
                            })
                          }
                        >
                          <Trash2Icon size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {open === r.id && (
                    <tr className="usage-row">
                      <td colSpan={5}>
                        <MaterialLinks materials={fs.materials} list={r.materials} fx={fx} go={go} />
                        <UsagePanel
                          empty="Niciun produs nu folosește implicit rețeta (se poate oferta pe ea din ofertare)."
                          groups={[
                            {
                              title: 'Produse care folosesc rețeta',
                              items: recipeProducts(state, r.id).map((p) => ({
                                key: p.id,
                                label: p.name,
                                sub:
                                  (p.flex
                                    ? fs.families.find((f) => f.id === p.flex.familyId)?.name || ''
                                    : familyNames[p.family]) +
                                  (!p.flex && !p.recipeId ? ' · prin familie' : '') +
                                  (p.active ? '' : ' · inactiv'),
                                inactive: !p.active,
                                onClick: () => focusTo(go, 'costs', { productId: p.id }),
                              })),
                            },
                            {
                              title: 'Rețeta implicită a familiei',
                              items: Object.entries(state.categories || {})
                                .filter(([, c]) => c.recipeId === r.id)
                                .map(([k]) => ({
                                  key: k,
                                  label: familyNames[k],
                                  sub: 'pentru produsele fără rețetă proprie',
                                  onClick: () => focusTo(go, 'costs', { section: k }),
                                })),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

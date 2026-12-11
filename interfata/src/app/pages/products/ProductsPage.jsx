import * as React from 'react';
import { focusTo, useFocus, useSubnav } from '../../lib/focus';
import { SectionLabelsButton } from './section-labels';
import { RecipeField } from './recipe-select';
import { JarCapField, RetailDefaultsSummary } from './accessory-fields';
import { recipeById } from '../../engine/recipes';
import { toast } from 'sonner';
import { CalculatorIcon, CopyIcon, PackageIcon, PlusIcon, SearchIcon } from '../../icons';
import { DuplicateDialog, canDuplicate } from './product-duplicate';
import { ColorVariants } from './color-variants';
import { CatalogImportPanel } from './catalog-import';
import { Badge, RecordHeader } from '../../components/record/Record';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import {
  getProductNeck,
  isPreformFamily,
  neckHandleDiameter,
  retailAccessoryInclusion,
  stripPreformMismatchNote,
} from '../../engine/suppliers';
import { familyNames, formatNumber, formatVolumeText, segmentNames } from '../../lib/format';
import { formatVolume } from '../../engine/formula';
import {
  defaultPackagingMode,
  findPackagingRowForProduct,
  packagingModeOptions,
  usesPackagingCatalog,
} from '../../engine/packaging-catalog';
import {
  hasWeightVariants,
  primaryProducts,
  productBaseName,
  productionRates,
  setGroupField,
} from '../../engine/pricing';
import {
  CheckboxField,
  Field,
  Input,
  NativeSelect,
  SelectField,
  Textarea,
  UnitNumberInput,
  VolumeInput,
  familyOptions,
} from '../../components/ui/form-controls';
import { randomId } from '../SalesWizard';
import { ProductUnitsSection } from '../FlexCategoriesPanel';
import {
  CALCULATION_MODEL_OPTIONS,
  FactoryPriceSummary,
  FactoryPriceTables,
  PetWeightVariants,
  assignProductMachineChoice,
  deleteProductsWithVariants,
  markProductsReviewed,
  setProductHourlyOutput,
  setProductsActive,
} from './factory-costs';

import { ClosureFields, ClosurePriceSummary, isClosure, newClosureProduct } from './closures-table';
import { machineChoiceOptions } from '../machine-groups-panel';
import { CLOSURE_FAMILIES } from '../../engine/closures';
import { editClosureSettings } from '../closure-settings';
import {
  FlexConvertButton,
  FlexProductFields,
  FlexUnitPrices,
  isFlexProduct,
  newFlexProduct,
} from './flex-product';
import { editFlexSettings, flexView } from '../flex-settings';
import { PurchaseBlock } from '../purchase/PurchaseDialog';
import { AchHint } from '../purchase/AchPricesCard';
import { SourcingToggle } from '../purchase/purchase-ui';
import { SubcategoryBar, SubcategoryField, setProductSubcategory, subcategoryOptions } from './subcategories';
import { PetCansBanner } from './pet-cans';
import { purchaseUsage } from '../../engine/purchase';

export function ProductsPage({
  state: e,
  edit: t,
  locked: n,
  advanced: r,
  go: i,
  context: a,
  onFormula: _o,
}) {
  let [s, c] = React.useState('pet'),
    [l, u] = React.useState(false),
    [d, f] = React.useState('all'),
    [p, m] = React.useState(''),
    [h, g] = React.useState(null),
    [v, y] = React.useState([]),
    [b, x] = React.useState('none'),
    [S, C] = React.useState(null),
    [w, T] = React.useState('24'),
    [E, D] = React.useState('bag'),
    [O, ee] = React.useState('usual'),
    [te, k] = React.useState(false),
    [famFocus, setFamFocus] = React.useState(null),
    // 2.18.0: familia flexibilă afișată (Folii, Saci, Pungi…); null = toate.
    [flexFam, setFlexFam] = React.useState(null),
    // 2.19.0: subcategoria afișată în familia aleasă (null = toate, '' = fără subcategorie).
    [subFam, setSubFam] = React.useState(null),
    // 2.19.0: produsele trimise din Verificare (ex. „fără preț: alege utilajul”), afișate împreună.
    [onlyIds, setOnlyIds] = React.useState(null),
    // 2.27.0: duplicarea produsului deschis (ex. alt gramaj de flacon HDPE).
    [dupOpen, setDupOpen] = React.useState(false),
    flexFams = flexView(e).families,
    A = React.useMemo(
      () =>
        primaryProducts(e.products)
          .sort(
            (e, t) => Object.keys(familyNames).indexOf(e.family) - Object.keys(familyNames).indexOf(t.family),
          )
          .filter(
            (e) =>
              (d === 'all' || e.family === d) &&
              (d !== 'film' || !flexFam || e.flex?.familyId === flexFam) &&
              (d === 'film' || d === 'all' || subFam === null || (e.subcategoryId || '') === subFam) &&
              (!onlyIds || onlyIds.ids.has(e.id) || (!!e.petGroupId && onlyIds.ids.has(e.petGroupId))) &&
              `${e.name} ${e.neck}`.toLowerCase().includes(p.toLowerCase()),
          ),
      [e.products, d, p, flexFam, onlyIds, subFam],
    ),
    j = e.products.find((e) => e.id === h),
    // Salt din Cheltuieli (materie primă → produs): se deschide fișa produsului.
    _focus = useFocus('costs', (tg) => {
      // 2.15.0: submeniul „Produse → secția” filtrează lista pe familia aleasă.
      tg.section &&
        (f(String(tg.section).split(':')[0]),
        setFlexFam(String(tg.section).startsWith('film:') ? String(tg.section).slice(5) : null),
        setSubFam(null),
        m(''));
      tg.productId && g(tg.productId);
      tg.productIds &&
        (f('all'),
        m(''),
        setFlexFam(null),
        setOnlyIds({
          // variantele de gramaj se văd prin produsul lor (volum + filet)
          ids: new Set(
            tg.productIds.flatMap((id) =>
              [id, e.products.find((x) => x.id === id)?.petGroupId].filter(Boolean),
            ),
          ),
          label: tg.label || tg.productIds.length + ' produse',
        }));
      // Din costul de achiziție: materia primă comună a familiei (Modelul de calcul).
      tg.family &&
        (f(tg.family),
        y([]),
        x('none'),
        m(''),
        setFamFocus(tg.family),
        setTimeout(() => {
          let el = document.querySelector('[data-family-model]');
          el && ((el.open = true), el.scrollIntoView({ block: 'center' }));
        }, 150));
    }),
    _sub = useSubnav('costs', d === 'all' ? null : d === 'film' && flexFam ? 'film:' + flexFam : d),
    cl = isClosure(j),
    fx = isFlexProduct(j),
    film = j?.family === 'film',
    closuresView = CLOSURE_FAMILIES.includes(d),
    M = v.filter((e) => A.some((t) => t.id === e)),
    Mc = M.filter((id) => isClosure(e.products.find((x) => x.id === id))),
    setClosureModel = (model) =>
      editClosureSettings(t, (_, s) => {
        for (let x of s.products)
          Mc.includes(x.id) &&
            ((x.model = model), model === 'injection' && x.materialId == null && (x.materialId = 'hdpe'));
      }),
    N = (e, n) =>
      t((t) => {
        e === 'name' || e === 'volumeMl'
          ? setGroupField(t, h, e, n)
          : e === 'hourlyOutput'
            ? setProductHourlyOutput(t, h, n)
            : (t.products.find((e) => e.id === h)[e] = n);
      }),
    P = new Set(e.products.filter((e) => v.includes(e.id)).map((e) => e.unit)).size === 1,
    ne = j ? j.model || e.categories[j.family].model : null,
    re = (t) => [
      {
        value: 'none',
        label: 'Alege utilajul sau familia',
      },
      // 2.22.0: familiile de utilaje (media) și utilajele secției.
      ...machineChoiceOptions(
        e,
        (e.machines || [])
          .filter((e) => e.active && e.families.includes(t))
          .map((e) => ({
            value: e.id,
            label: e.name,
          })),
        (m) => (m.families || []).includes(t),
        j?.machineGroupId ? 'g:' + j.machineGroupId : j?.machineId,
      ),
    ];
  function ie(e, t, n) {
    assignProductMachineChoice(e, t, n);
  }
  function ae() {
    let nid = randomId(),
      n = d === 'all' ? s : d;
    if (n === 'film') {
      // 2.18.0: produsul nou intră în familia flexibilă aleasă (înainte se pornea mereu din prima familie).
      let c = newFlexProduct(e, flexFam);
      (editFlexSettings(t, (_, s) => {
        s.products.push(c);
      }),
        g(c.id));
      return;
    }
    if (CLOSURE_FAMILIES.includes(n)) {
      let c = newClosureProduct(n);
      // 2.19.0: cu o subcategorie aleasă în filtre, produsul nou intră în ea.
      d !== 'all' && subFam && (c.subcategoryId = subFam);
      (t((t) => {
        t.products.push(c);
      }),
        g(c.id));
      return;
    }
    (t((t) =>
      t.products.push({
        id: nid,
        ...(n === 'pet' || n === 'jars'
          ? {
              petGroupId: nid,
              petUsual: true,
            }
          : {}),
        productionMode: 'fixed',
        name: 'Produs nou',
        family: n,
        ...(d !== 'all' && subFam ? { subcategoryId: subFam } : {}),
        unit: n === 'film' ? 'kg' : 'buc',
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
        packaging: 'bag',
        packagingFlags: {
          bag: true,
          tray: false,
          stretch: true,
          pallet: false,
        },
        packagingCost: null,
        acquisition: null,
        materialEurKg: null,
        retailCap: n === 'pet' || n === 'hdpe' ? null : 0,
        retailHandle: 0,
        includePallet: false,
        active: true,
        reviewed: false,
        note: '',
        markup: {},
      }),
    ),
      g(nid));
  }
  let I = null;
  if (j && ne !== 'purchase')
    try {
      I = productionRates(e, j);
    } catch {}
  return (
    <>
      <div className="list-toolbar">
        <div className="search-input">
          <SearchIcon size={17} />
          <Input
            aria-label="Caută produs"
            placeholder="Caută produs, volum, filet…"
            value={p}
            onChange={(e) => {
              (m(e.target.value), y([]));
            }}
          />
        </div>
        <SelectField
          label="Familia produselor"
          value={d}
          onChange={(e) => {
            (f(e), y([]), x('none'), setFlexFam(null), setSubFam(null));
          }}
          options={[
            {
              value: 'all',
              label: 'Toate produsele',
            },
            ...familyOptions,
          ]}
        />
        <SectionLabelsButton state={e} edit={t} locked={n} />
        <CatalogImportPanel state={e} edit={t} locked={n} />
        <Button disabled={n} onClick={() => (d === 'all' ? u(true) : ae())}>
          <PlusIcon />
          Produs
        </Button>
      </div>
      {onlyIds && (
        <div className="info-note only-ids" data-only-ids>
          {'Din Verificare: '}
          <b>{onlyIds.label}</b>
          {' · '}
          {A.length}
          {A.length === 1 ? ' produs afișat' : ' produse afișate'}
          <Button size="sm" variant="outline" onClick={() => setOnlyIds(null)}>
            Arată toate produsele
          </Button>
        </div>
      )}
      <p className="subtle-note">
        Schimbi utilajul sau productivitatea și vezi imediat noul preț de fabrică, pentru fiecare ambalare.
        Prețurile sunt pe unitatea produsului, fără TVA, adaos comercial și livrare către client. Transportul
        de aprovizionare este inclus în materia primă.
      </p>
      {d === 'film' && (
        // 2.18.0: familiile flexibile ca subcategorii (filtru), cu numărul de produse; „+ Produs” intră în familia aleasă.
        <div className="flex-family-chips" data-flex-families>
          <button type="button" aria-pressed={!flexFam} onClick={() => (setFlexFam(null), y([]))}>
            Toate <small>{e.products.filter((x) => x.flex).length}</small>
          </button>
          {flexFams.map((fm) => (
            <button
              key={fm.id}
              type="button"
              aria-pressed={flexFam === fm.id}
              className={fm.active === false ? 'off' : undefined}
              onClick={() => (setFlexFam(fm.id), y([]))}
            >
              {fm.name} <small>{e.products.filter((x) => !x.colorOf && x.flex?.familyId === fm.id).length}</small>
            </button>
          ))}
          <button
            type="button"
            className="link"
            onClick={() => focusTo(i, 'flexible', flexFam ? { familyId: flexFam } : {})}
          >
            Traseul și regulile familiei
          </button>
        </div>
      )}
      {(d === 'pet' || d === 'closures') && <PetCansBanner state={e} edit={t} locked={n} />}
      {d !== 'all' && d !== 'film' && (
        <SubcategoryBar
          state={e}
          edit={t}
          locked={n}
          family={d}
          value={subFam}
          onChange={(v) => (setSubFam(v), y([]))}
          counts={primaryProducts(e.products)
            .filter((x) => x.family === d)
            .reduce(
              (m, x) => m.set(x.subcategoryId || '', (m.get(x.subcategoryId || '') || 0) + 1),
              new Map(),
            )}
        />
      )}
      {d === 'hdpe' && e.categories.hdpe && (
        // 2.16.0: rețeta implicită a flacoanelor PE/PP (din lista comună); un produs poate avea rețeta lui.
        <div className="panel panel-pad family-recipe-bar" data-family-recipe="hdpe">
          <RecipeField
            state={e}
            section="blow"
            label={'Rețeta implicită pentru ' + familyNames.hdpe}
            hint="Se folosește la produsele fără rețetă proprie. Fiecare produs poate alege altă rețetă în fișa lui."
            disabled={n}
            value={e.categories.hdpe.recipeId}
            inherit="Fără rețetă implicită"
            go={i}
            onChange={(v) =>
              t((t) => {
                t.categories.hdpe.recipeId = v;
              })
            }
          />
        </div>
      )}
      <div className="product-review-toolbar">
        <label className="check-label">
          <input
            type="checkbox"
            aria-label="Selectează toate produsele filtrate"
            checked={A.length > 0 && A.every((e) => v.includes(e.id))}
            onChange={(e) => y(e.target.checked ? A.map((e) => e.id) : [])}
          />
          {'Toate cele '}
          {A.length}
          {' produse'}
        </label>
        <span>
          {closuresView
            ? 'Capace, mânere și pompițe: mașina, cavitățile și ciclul se schimbă direct în tabel; restul din fișă („Editează”).'
            : d === 'film'
              ? 'Ambalaje flexibile: produsele sunt grupate pe familii; utilajele și productivitatea vin din traseul familiei, iar o schimbare pe rând devine excepția produsului.'
              : d === 'all'
                ? 'Utilajul și productivitatea se schimbă direct în tabel; restul datelor din fișa produsului („Editează”).'
                : 'Un produs = volum + filet. Gramajele sunt variante ale lui.'}
        </span>
      </div>
      {M.length > 0 && (
        <div className="bulk-review-actions">
          <b>
            {M.length}
            {M.length === 1 ? ' produs selectat' : ' produse selectate'}
          </b>
          <Button variant="outline" disabled={n} onClick={() => t((e) => setProductsActive(e, M, true))}>
            Activează produsele
          </Button>
          <Button variant="outline" disabled={n} onClick={() => t((e) => setProductsActive(e, M, false))}>
            Dezactivează
          </Button>
          {(() => {
            // 2.19.0: subcategoria pentru toată selecția (produse din aceeași familie, fără flexibile).
            let fams = new Set(M.map((id) => e.products.find((x) => x.id === id)?.family));
            if (fams.size !== 1 || fams.has('film')) return null;
            let fam = [...fams][0];
            return (
              <NativeSelect
                label="Subcategoria selecției"
                disabled={n}
                value="keep"
                options={[
                  { value: 'keep', label: 'Mută în subcategoria…' },
                  ...subcategoryOptions(e, fam, null),
                ]}
                onChange={(v) => v !== 'keep' && t((s) => M.forEach((id) => setProductSubcategory(s, id, v)))}
              />
            );
          })()}
          {Mc.length > 0 && (
            <>
              <Button variant="outline" disabled={n} onClick={() => setClosureModel('injection')}>
                Fabricate de noi
              </Button>
              <Button variant="outline" disabled={n} onClick={() => setClosureModel('purchase')}>
                Cumpărate
              </Button>
            </>
          )}
          <Button variant="destructive" disabled={n} onClick={() => k(true)}>
            Șterge selecția
          </Button>
          <Button variant="ghost" onClick={() => y([])}>
            Deselectează
          </Button>
        </div>
      )}
      {v.length > 0 && (
        <details className="bulk-production">
          <summary>Alocă utilaj / productivitate selecției</summary>
          <div className="bulk-bar">
            <b>
              {v.length}
              {v.length === 1 ? ' produs bifat' : ' produse bifate'}
            </b>
            <SelectField
              label="Utilaj pentru selecție"
              value={b}
              onChange={x}
              options={[
                {
                  value: 'none',
                  label: 'Alege utilajul',
                },
                ...(e.machines || [])
                  .filter(
                    (t) =>
                      t.active &&
                      v.every((n) => t.families.includes(e.products.find((e) => e.id === n).family)),
                  )
                  .map((e) => ({
                    value: e.id,
                    label: e.name,
                  })),
              ]}
            />
            {!Mc.length && (
              <Field
                label="Producție bună (opțional)"
                hint={P ? void 0 : 'Selectează produse cu aceeași unitate pentru a aplica productivitatea.'}
              >
                <UnitNumberInput
                  unit={
                    (new Set(e.products.filter((e) => v.includes(e.id)).map((e) => e.unit)).size === 1
                      ? e.products.find((e) => v.includes(e.id))?.unit
                      : 'UM') + ' / 24 h'
                  }
                  disabled={n || !P}
                  value={P ? S : null}
                  onChange={C}
                />
              </Field>
            )}
            <Button
              disabled={n || b === 'none'}
              onClick={() =>
                t((e) => {
                  v.forEach((t) => {
                    (ie(e, t, b), P && !Mc.length && S != null && setProductHourlyOutput(e, t, S / 24));
                  });
                })
              }
            >
              Aplică selecției
            </Button>
            <Button variant="ghost" onClick={() => y([])}>
              Deselectează
            </Button>
          </div>
        </details>
      )}
      <FactoryPriceTables
        state={e}
        edit={t}
        locked={n}
        rows={A}
        scope={O}
        checked={v}
        setChecked={y}
        onSelect={g}
        onSheet={(id) => focusTo(i, 'analysis', { productId: id })}
        go={i}
      />
      <Dialog open={te} onOpenChange={k}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {'Ștergi '}
              {M.length}
              {M.length === 1 ? ' produs?' : ' produse?'}
            </DialogTitle>
            <DialogDescription>
              Se elimină produsele selectate și toate gramajele lor din catalogul de lucru. Preformele,
              edițiile publicate și ofertele emise se păstrează. Până la salvare poți folosi „Renunță”.
            </DialogDescription>
          </DialogHeader>
          <Button variant="outline" onClick={() => k(false)}>
            Înapoi
          </Button>
          <Button
            variant="destructive"
            disabled={n}
            onClick={() => {
              (t((e) => deleteProductsWithVariants(e, M)), y([]), k(false));
            }}
          >
            Confirmă ștergerea
          </Button>
        </DialogContent>
      </Dialog>
      {d === 'film' && (
        <p className="subtle-note">
          {'Familiile, geometria, traseele și minimele flexibilelor se configurează în '}
          <button className="text-link" onClick={() => i?.('flexible')}>
            Ambalaje flexibile
          </button>
          . Prețurile din tabel sunt pe kilogram.
        </p>
      )}
      {(r || famFocus === d) && d !== 'all' && (
        <details className="advanced-box" data-family-model={d}>
          <summary>
            {'Modelul de calcul pentru '}
            {familyNames[d]}
          </summary>
          <div className="form-grid">
            <Field label="Tipul de calcul">
              <SelectField
                disabled={n}
                value={e.categories[d].model}
                onChange={(e) =>
                  t((t) => {
                    t.categories[d].model = e;
                  })
                }
                options={CALCULATION_MODEL_OPTIONS}
              />
            </Field>
            <Field label={d === 'hdpe' ? 'Preț materie primă fără rețetă' : 'Materie primă comună'}>
              <UnitNumberInput
                unit="€ / kg"
                disabled={n}
                value={e.categories[d].materialEurKg}
                onChange={(e) =>
                  t((t) => {
                    t.categories[d].materialEurKg = e;
                  })
                }
              />
              {purchaseUsage(e, 'category:' + d).length > 0 && (
                <small className="muted">
                  Referință de indexare pentru {purchaseUsage(e, 'category:' + d).length} produse cumpărate ·{' '}
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => focusTo(i, 'purchases', { materialRef: 'category:' + d })}
                  >
                    vezi lista
                  </button>
                </small>
              )}
            </Field>
            <div className="span-2">
              <Field
                label="Formula tehnică a familiei"
                hint="Borcanele trebuie să includă capac. Variabile: material, productie, ambalare, capac, indirecte, profit, achizitie, gramaj, curs, rebut."
              >
                <Textarea
                  disabled={n}
                  value={e.categories[d].formula}
                  onChange={(e) =>
                    t((t) => {
                      t.categories[d].formula = e.target.value;
                    })
                  }
                />
              </Field>
            </div>
          </div>
        </details>
      )}
      <Dialog open={l} onOpenChange={u}>
        <DialogContent className="admin-dialog">
          <DialogHeader>
            <DialogTitle>Adaugă produs</DialogTitle>
            <DialogDescription>
              Alege familia. Formula și cheltuielile vor fi preluate din configurarea ei.
            </DialogDescription>
          </DialogHeader>
          <Field label="Familia produsului">
            <SelectField value={s} onChange={(e) => c(e)} options={familyOptions} />
          </Field>
          <Button
            disabled={n}
            onClick={() => {
              (u(false), ae());
            }}
          >
            Continuă
          </Button>
        </DialogContent>
      </Dialog>
      <DuplicateDialog
        state={e}
        edit={t}
        p={j}
        open={dupOpen && !!j}
        onClose={() => setDupOpen(false)}
        onDone={(id) => (setDupOpen(false), g(id))}
      />
      <Dialog open={!!j} onOpenChange={(e) => !e && g(null)}>
        <DialogContent className="admin-dialog product-dialog" saveScope="edition" autoPrimary={false}>
          {j ? (
            <RecordHeader
              icon={PackageIcon}
              tone="slate"
              objectLabel={'Produs · ' + (familyNames[j.family] || j.family)}
              title={formatVolumeText(productBaseName(j)) + (hasWeightVariants(j) ? ' · ' + j.neck : '')}
              titleAs={DialogTitle}
              subtitleAs={DialogDescription}
              subtitle="Completezi datele produsului. Cheltuielile și politica comercială se preiau automat."
              badges={
                <>
                  <Badge tone={j.active ? 'green' : 'neutral'}>{j.active ? 'Activ' : 'Inactiv'}</Badge>
                  <Badge tone={ne === 'purchase' ? 'blue' : 'neutral'}>
                    {ne === 'purchase' ? 'Cumpărat de la furnizor' : 'Fabricat de noi'}
                  </Badge>
                  {j.reviewed && <Badge tone="green">Verificat</Badge>}
                </>
              }
              actions={[
                {
                  key: 'sheet',
                  label: 'Fișa de calcul',
                  icon: CalculatorIcon,
                  onClick: () => (g(null), focusTo(i, 'analysis', { productId: j.id })),
                },
                ...(canDuplicate(j) && !n
                  ? [{ key: 'duplicate', label: 'Duplică', icon: CopyIcon, onClick: () => setDupOpen(true) }]
                  : []),
              ]}
              fields={[
                { label: 'Familie', value: familyNames[j.family] || j.family },
                { label: 'Se vinde la', value: j.unit },
                j.volumeMl ? { label: 'Volum', value: formatVolume(j.volumeMl) } : null,
                j.neck ? { label: 'Filet / gât', value: j.neck } : null,
                { label: 'Obținere', value: ne === 'purchase' ? 'Cumpărat' : 'Fabricat' },
              ]}
            />
          ) : (
            <DialogHeader>
              <DialogTitle>Produs</DialogTitle>
              <DialogDescription>Completezi datele produsului.</DialogDescription>
            </DialogHeader>
          )}
          {j && (
            <div className="product-sheet">
              <div className="product-sheet-fields">
                <section className="form-section">
                  <h3>Produsul</h3>
                  <div className="form-grid">
                    <div className="span-2">
                      <Field label="Denumire">
                        <Input
                          data-kind="product"
                          disabled={n}
                          value={formatVolumeText(j.name)}
                          onChange={(e) => N('name', e.target.value)}
                        />
                      </Field>
                    </div>
                    <Field label="Familie">
                      <SelectField
                        disabled={n || !!j.petGroupId}
                        value={j.family}
                        onChange={(e) =>
                          t((t) => {
                            let n = t.products.find((e) => e.id === j.id);
                            ((n.family = e),
                              isPreformFamily(n) && (n.unit = 'buc'),
                              (n.subcategoryId = null),
                              (n.machineId = null),
                              (n.machineGroupId = null),
                              (n.model = null),
                              (n.reviewed = false));
                          })
                        }
                        options={
                          cl
                            ? familyOptions.filter((f) => CLOSURE_FAMILIES.includes(f.value))
                            : familyOptions.filter((f) => !CLOSURE_FAMILIES.includes(f.value))
                        }
                      />
                    </Field>
                    {!film && (
                      <Field label="Subcategorie">
                        <SubcategoryField state={e} edit={t} locked={n} p={j} />
                      </Field>
                    )}
                    {!cl && !film && (
                      <Field label="Volum">
                        <VolumeInput
                          key={j.id}
                          label="Volum produs"
                          disabled={n}
                          value={j.volumeMl}
                          onChange={(e) => N('volumeMl', e)}
                        />
                      </Field>
                    )}
                  </div>
                </section>
                {hasWeightVariants(j) && j.preformId && (
                  <PetWeightVariants state={e} edit={t} locked={n} p={j} onSelect={g} packaging={E} />
                )}
                {film && !fx && <FlexConvertButton state={e} edit={t} locked={n} p={j} />}
                {cl ? (
                  <>
                    <ClosureFields state={e} edit={t} locked={n} p={j} go={i} />
                    <ColorVariants state={e} edit={t} locked={n} p={j} />
                  </>
                ) : fx ? (
                  <>
                    <FlexProductFields state={e} edit={t} locked={n} p={j} go={i} />
                    <ColorVariants state={e} edit={t} locked={n} p={j} />
                  </>
                ) : (
                  <>
                    <section className="form-section">
                      <h3>Cum obținem produsul</h3>
                      <SourcingToggle state={e} edit={t} locked={n} p={j} />
                      <AchHint productId={j.id} go={i} />
                    </section>
                    <ProductUnitsSection p={j} state={e} edit={t} locked={n} />
                    {ne === 'purchase' ? (
                      <section className="form-section">
                        <h3>Achiziția</h3>
                        <PurchaseBlock state={e} edit={t} locked={n} p={j} go={i} />
                      </section>
                    ) : (
                      <>
                        <section className="form-section">
                          <h3>Material și producție</h3>
                          <div className="form-grid">
                            {ne === 'pet' ? (
                              hasWeightVariants(j) && j.preformId ? (
                                <div className="span-2 inherited-summary">
                                  <b>
                                    {j.neck}
                                    {' · '}
                                    {formatNumber(j.grams || 0, 2)}
                                    {' g'}
                                  </b>
                                  <span>Alege un gramaj din tabelul de mai sus.</span>
                                </div>
                              ) : (
                                <div className="span-2">
                                  <Field
                                    label="Preformă"
                                    hint="Se folosește furnizorul preferat configurat în Preforme & furnizori, cu transport până la Focșani."
                                  >
                                    <SelectField
                                      label="Preforma produsului"
                                      disabled={n}
                                      value={j.preformId || 'none'}
                                      onChange={(e) =>
                                        t((t) => {
                                          let n = t.products.find((e) => e.id === j.id);
                                          n.preformId = e === 'none' ? null : e;
                                          let r = t.preforms.find((t) => t.id === e);
                                          (r && ((n.grams = r.grams), (n.neck = r.neck)),
                                            (n.reviewed = false));
                                        })
                                      }
                                      options={[
                                        {
                                          value: 'none',
                                          label: 'Selectează preforma',
                                        },
                                        ...e.preforms.map((e) => ({
                                          value: e.id,
                                          label: `${e.neck} · ${formatNumber(e.grams)} g · ${e.color}`,
                                        })),
                                      ]}
                                    />
                                  </Field>
                                </div>
                              )
                            ) : (
                              <>
                                <Field label="Gramaj produs">
                                  <UnitNumberInput
                                    unit="g"
                                    disabled={n}
                                    value={j.grams}
                                    onChange={(e) => N('grams', e)}
                                  />
                                </Field>
                                {j.family === 'hdpe' ? (
                                  <>
                                    {/* 2.16.0: materia primă din rețetă (lista comună); prețul vechi €/kg rămâne până îl ștergi. */}
                                    <RecipeField
                                      state={e}
                                      section="blow"
                                      disabled={n}
                                      value={j.recipeId}
                                      go={i}
                                      inherit={
                                        j.materialEurKg != null
                                          ? 'Fără rețetă: prețul propriu de mai jos'
                                          : 'Ca familia: ' +
                                            (recipeById(e, e.categories.hdpe?.recipeId)?.name ||
                                              (e.categories.hdpe?.materialEurKg != null
                                                ? formatNumber(e.categories.hdpe.materialEurKg, 3) + ' €/kg'
                                                : 'de ales'))
                                      }
                                      onChange={(v) => N('recipeId', v)}
                                    />
                                    {j.materialEurKg != null && (
                                      <Field
                                        label="Preț propriu (fără rețetă)"
                                        hint="Golește câmpul ca produsul să preia rețeta familiei."
                                      >
                                        <UnitNumberInput
                                          unit="€ / kg"
                                          disabled={n}
                                          value={j.materialEurKg}
                                          onChange={(e) => N('materialEurKg', e)}
                                        />
                                      </Field>
                                    )}
                                  </>
                                ) : (
                                  <Field label="Materie primă">
                                    <UnitNumberInput
                                      unit="€ / kg"
                                      disabled={n}
                                      value={j.materialEurKg}
                                      onChange={(e) => N('materialEurKg', e)}
                                    />
                                  </Field>
                                )}
                              </>
                            )}
                            <div className="span-2">
                              <Field
                                label="Utilaj"
                                hint={
                                  hasWeightVariants(j)
                                    ? 'Utilajul și productivitatea se aplică tuturor gramajelor acestui produs.'
                                    : void 0
                                }
                              >
                                <SelectField
                                  disabled={n}
                                  value={j.machineGroupId ? 'g:' + j.machineGroupId : j.machineId || 'none'}
                                  onChange={(e) => t((t) => ie(t, j.id, e))}
                                  options={re(j.family)}
                                />
                              </Field>
                            </div>
                            <div className="span-2">
                              <CheckboxField
                                disabled={n}
                                checked={j.hourlyOutput != null}
                                onChange={(e) => N('hourlyOutput', e ? (I?.hourlyOutput ?? 0) : null)}
                              >
                                Productivitate proprie acestui produs
                              </CheckboxField>
                            </div>
                            <Field label="Producție bună aproximativă">
                              <UnitNumberInput
                                unit={j.unit + ' / ' + (w === '24' ? '24 h' : 'oră')}
                                disabled={n || j.hourlyOutput == null}
                                value={I?.hourlyOutput == null ? null : I.hourlyOutput * Number(w)}
                                onChange={(e) => N('hourlyOutput', e == null ? null : e / Number(w))}
                              />
                            </Field>
                            <Field label="În intervalul">
                              <SelectField
                                value={w}
                                onChange={T}
                                options={[
                                  {
                                    value: '24',
                                    label: '24 de ore',
                                  },
                                  {
                                    value: '1',
                                    label: 'O oră',
                                  },
                                ]}
                              />
                            </Field>
                          </div>
                          <div className="inherited-summary">
                            {I?.production && (
                              <span>
                                <b>{I.production.machineName}</b>
                                {' · '}
                                {I.production.ruleName}
                                {' · simulare 1.000 '}
                                {j.unit}
                              </span>
                            )}
                            <span>
                              {'Consum: '}
                              <b>
                                {I?.energyKw == null ? 'de completat' : formatNumber(I.energyKw) + ' kWh/oră'}
                              </b>
                            </span>
                            <span>
                              {'Operatori: '}
                              <b>{I?.operators == null ? 'de completat' : formatNumber(I.operators, 2)}</b>
                            </span>
                          </div>
                        </section>
                        {usesPackagingCatalog(e, j) ? (
                          <section className="form-section">
                            <h3>Ambalare după volum</h3>
                            <p className="help-text">
                              {'Bucățile din fiecare ambalaj se preiau din tabelul familiei pentru '}
                              {formatVolume(j.volumeMl)}.
                            </p>
                            <Field label="Ambalare implicită la ofertare">
                              <SelectField
                                disabled={n}
                                value={defaultPackagingMode(j)}
                                onChange={(e) => N('defaultPackaging', e)}
                                options={packagingModeOptions}
                              />
                            </Field>
                            <Field label="Varianta calculată aici">
                              <SelectField
                                label="Simulează ambalarea"
                                value={E}
                                onChange={(e) => D(e)}
                                options={packagingModeOptions}
                              />
                            </Field>
                            <div className="packaging-summary">
                              {packagingModeOptions.map((t) => (
                                <p key={t.value}>
                                  <b>{t.label}</b>
                                  <span>
                                    {findPackagingRowForProduct(e, j)?.[t.value] ?? 'De completat'}
                                    {' buc / ambalaj'}
                                  </span>
                                </p>
                              ))}
                            </div>
                            <Button
                              variant="outline"
                              onClick={() => {
                                (g(null), i?.('packaging'));
                              }}
                            >
                              Editează tabelul de ambalare
                            </Button>
                            <details>
                              <summary>Capacități logistice de bază ale produsului</summary>
                              <Field label="Bucăți / palet">
                                <UnitNumberInput
                                  unit={j.unit + ' / palet'}
                                  disabled={n}
                                  value={j.unitsPerPallet ?? null}
                                  onChange={(e) => N('unitsPerPallet', e)}
                                />
                              </Field>
                              <Field label="Bucăți / camion">
                                <UnitNumberInput
                                  unit={j.unit + ' / camion'}
                                  disabled={n}
                                  value={j.truckUnits}
                                  onChange={(e) => N('truckUnits', e)}
                                />
                              </Field>
                              <p className="help-text">
                                Valorile pe volum și ambalare din Ambalare au prioritate față de aceste
                                capacități.
                              </p>
                            </details>
                          </section>
                        ) : (
                          <section className="form-section">
                            <h3>Ce includem în ambalare?</h3>
                            <div className="check-grid">
                              {[
                                ['bag', 'Sac / husă folie'],
                                ['tray', 'Tăviță carton'],
                                ['stretch', 'Stretch pe palet'],
                                ['pallet', 'Palet'],
                              ].map(([e, r]) => (
                                <CheckboxField
                                  key={e}
                                  disabled={n}
                                  checked={j.packagingFlags?.[e] === true}
                                  onChange={(n) =>
                                    t((t) => {
                                      let r = t.products.find((e) => e.id === j.id);
                                      ((r.packagingFlags ??= {
                                        bag: false,
                                        tray: false,
                                        stretch: false,
                                        pallet: false,
                                      }),
                                        (r.packagingFlags[e] = n),
                                        (r.packaging = 'bag'));
                                    })
                                  }
                                >
                                  {r}
                                </CheckboxField>
                              ))}
                            </div>
                            <div className="form-grid">
                              {j.packagingFlags?.bag && (
                                <Field label="Bucăți / sac sau husă">
                                  <UnitNumberInput
                                    unit="buc / sac"
                                    disabled={n}
                                    value={j.packUnits}
                                    onChange={(e) => N('packUnits', e)}
                                  />
                                </Field>
                              )}
                              {j.packagingFlags?.tray && (
                                <Field label="Bucăți / tăviță">
                                  <UnitNumberInput
                                    unit="buc / tăviță"
                                    disabled={n}
                                    value={j.trayUnits}
                                    onChange={(e) => N('trayUnits', e)}
                                  />
                                </Field>
                              )}
                              {(j.packagingFlags?.stretch || j.packagingFlags?.pallet) && (
                                <Field
                                  label="Bucăți / palet"
                                  hint={'Gol = valoarea comună: ' + e.config.unitsPallet}
                                >
                                  <UnitNumberInput
                                    unit="buc / palet"
                                    disabled={n}
                                    value={j.unitsPerPallet}
                                    onChange={(e) => N('unitsPerPallet', e)}
                                  />
                                </Field>
                              )}
                            </div>
                          </section>
                        )}
                      </>
                    )}
                    {j.family === 'jars' && (
                      <section className="form-section">
                        <h3>Capac inclus pentru fiecare client</h3>
                        {/* 2.16.0: capacul vine din Injecție (fabricat sau cumpărat acolo); lista veche de capace
                            cumpărate rămâne pentru borcanele care o folosesc. Costul intră în variabila „capac”. */}
                        <JarCapField state={e} p={j} disabled={n} go={i} edit={t} />
                      </section>
                    )}
                    <section className="form-section">
                      <h3>Livrare și accesorii</h3>
                      {!usesPackagingCatalog(e, j) && (
                        <Field label="Produse finite / camion">
                          <UnitNumberInput
                            unit={j.unit + ' / camion'}
                            disabled={n}
                            value={j.truckUnits}
                            onChange={(e) => N('truckUnits', e)}
                          />
                        </Field>
                      )}
                      {(j.family === 'pet' || j.family === 'hdpe') && (
                        <>
                          <div className="check-grid">
                            <CheckboxField
                              disabled={n}
                              checked={retailAccessoryInclusion(j, true).cap}
                              onChange={(e) => N('retailCapIncluded', e)}
                            >
                              Include capac · persoane fizice
                            </CheckboxField>
                            <CheckboxField
                              disabled={n || !neckHandleDiameter(getProductNeck(e, j))}
                              checked={retailAccessoryInclusion(j, true).handle}
                              onChange={(e) => N('retailHandleIncluded', e)}
                            >
                              Include mâner · persoane fizice
                            </CheckboxField>
                          </div>
                          <RetailDefaultsSummary state={e} p={j} />
                          <Button
                            variant="outline"
                            onClick={() => {
                              (g(null), i?.('preforms'));
                            }}
                          >
                            {'Completează în Preforme & furnizori → Capace & mânere PF'}
                          </Button>
                        </>
                      )}
                    </section>
                    {r && (
                      <details className="advanced-box">
                        <summary>Setări tehnice proprii produsului</summary>
                        <div className="form-grid">
                          <Field label="Model propriu">
                            <SelectField
                              disabled={n}
                              value={j.model || 'inherit'}
                              onChange={(e) => N('model', e === 'inherit' ? null : e)}
                              options={[
                                {
                                  value: 'inherit',
                                  label: 'Preia modelul familiei',
                                },
                                ...CALCULATION_MODEL_OPTIONS,
                              ]}
                            />
                          </Field>
                          <Field label="Consum propriu" hint="Gol = preia valoarea utilajului ales">
                            <UnitNumberInput
                              unit="kW"
                              disabled={n}
                              value={j.energyKw}
                              onChange={(e) => N('energyKw', e)}
                            />
                          </Field>
                          <Field label="Operatori proprii" hint="Gol = preia valoarea utilajului ales">
                            <UnitNumberInput
                              unit="pers."
                              disabled={n}
                              value={j.operators}
                              onChange={(e) => N('operators', e)}
                            />
                          </Field>
                          <div className="span-2">
                            <Field
                              label="Formulă proprie (opțional)"
                              hint="Gol = formula familiei. Adaosurile se modifică în Politici comerciale."
                            >
                              <Textarea
                                disabled={n}
                                value={j.formula}
                                onChange={(e) => N('formula', e.target.value)}
                              />
                            </Field>
                          </div>
                        </div>
                      </details>
                    )}
                  </>
                )}
                <section className="form-section product-markups">
                  <h3>Adaos propriu acestui produs</h3>
                  <p className="help-text">
                    Completezi doar categoriile cu procent diferit. Câmp gol = politica familiei și a
                    județului. Procentele sunt adaosuri la cost; 0% este o valoare explicită.
                  </p>
                  <div className="form-grid">
                    {Object.entries(segmentNames).map(([e, r]) => (
                      <Field key={e} label={r}>
                        <UnitNumberInput
                          label={'Adaos ' + r}
                          unit="%"
                          percent={true}
                          disabled={n}
                          placeholder="Preia politica"
                          value={j.markup[e] ?? null}
                          onChange={(n) =>
                            t((t) => {
                              let r = t.products.find((e) => e.id === j.id);
                              n == null
                                ? delete r.markup[e]
                                : ((r.markup[e] = n), (r.markupOverridesQuantity = true));
                            })
                          }
                        />
                      </Field>
                    ))}
                  </div>
                  <CheckboxField
                    disabled={n}
                    checked={!!j.markupOverridesQuantity}
                    onChange={(e) => N('markupOverridesQuantity', e)}
                  >
                    Procentele proprii au prioritate față de pragurile pe cantitate
                  </CheckboxField>
                  <p className="help-text">
                    Schimbarea se salvează în politica comercială și se publică prin activarea ediției.
                  </p>
                </section>
                <Field label="Observații interne">
                  <Textarea
                    disabled={n}
                    value={stripPreformMismatchNote(j.note)}
                    onChange={(e) => N('note', e.target.value)}
                  />
                </Field>
                <CheckboxField disabled={n} checked={j.active} onChange={(e) => N('active', e)}>
                  Produs activ
                </CheckboxField>
              </div>
              <aside className="product-cost-summary">
                {cl ? (
                  <ClosurePriceSummary state={e} p={j} go={i} />
                ) : (
                  <FactoryPriceSummary state={e} p={j} mode={E} onMode={D} go={i} onOpen={() => {}} />
                )}
                {fx && <FlexUnitPrices state={e} p={j} />}
                <Button className="w-full" onClick={() => g(null)}>
                  Gata · înapoi la produse
                </Button>
              </aside>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

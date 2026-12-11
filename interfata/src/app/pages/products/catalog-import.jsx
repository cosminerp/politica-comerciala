import * as React from 'react';
import { toast } from 'sonner';
import { LayersIcon } from '../../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { CheckboxField } from '../../components/ui/form-controls';
import { CLOSURE_FAMILIES, composeNeck, createClosureSettings } from '../../engine/closures';
import { FLEX_FAMILY, createFlexDefaults, createSegmentTiers, flexGeometry } from '../../engine/flex';
import { addColorVariant } from '../../engine/variants';
import { CLOSURE_CATALOG, FLEX_CATALOG, FLEX_GROUPS, HDPE_CATALOG, nameKey } from '../../lib/catalogs';
import { newClosureProduct } from './closures-table';
import { newFlexProduct } from './flex-product';
import { seedFlexSettings } from '../flex-settings';
import { randomId } from '../SalesWizard';

// 2.27.0 · Produse → „Produse din cataloage”: închiderile (lista de prețuri + cataloagele de capace, pompițe și
// triggere), ambalajele flexibile (folii, saci menajeri, pungi) și flacoanele / canistrele HDPE din oferte.
// Se poate apăsa de oricâte ori: ce există deja (după catalog sau după denumire) se completează, nu se dublează.
// Nu se șterge și nu se suprascrie nimic completat de utilizator (preț, furnizor, rețetă, utilaj, denumire).

var fold = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
var hasPurchaseData = (s, p) =>
  p.acquisition != null || p.acquisitionEur1000 != null || (s.purchaseOffers || []).some((o) => o.productId === p.id);
var addNote = (p, note) =>
  note && !String(p.note || '').includes(note) && (p.note = (p.note ? p.note + ' · ' : '') + note);

function report() {
  return { found: 0, completed: 0, activated: 0, added: 0, colors: 0, groups: 0, addedNames: [] };
}

function addColors(s, rep, p, colors, keyBase) {
  for (let c of colors || []) {
    let before = s.products.length;
    addColorVariant(s, p.id, c, randomId(), keyBase ? keyBase + '#' + nameKey(c) : null);
    s.products.length > before && rep.colors++;
  }
}

/** Închideri: completează cele existente, adaugă ce lipsește; culorile din catalog doar la cerere. */
export function applyClosureCatalog(s, { colors = false } = {}) {
  let rep = report(),
    pool = s.products.filter((p) => CLOSURE_FAMILIES.includes(p.family) && !p.colorOf),
    byKey = new Map(pool.filter((p) => p.catalogKey).map((p) => [p.catalogKey, p])),
    used = new Set(byKey.values());
  s.closureSettings ??= createClosureSettings();
  for (let e of CLOSURE_CATALOG) {
    let p = byKey.get(e.key),
      alias = false;
    if (!p) {
      let exact = nameKey(e.name),
        aliases = (e.alias || []).map(nameKey);
      p = pool.find((x) => !used.has(x) && !x.catalogKey && nameKey(x.name) === exact);
      p ||
        ((p = pool.find((x) => !used.has(x) && !x.catalogKey && aliases.includes(nameKey(x.name)))), (alias = !!p));
    }
    let model = e.family === 'dosing' ? 'purchase' : 'injection';
    if (p) {
      used.add(p);
      rep.found++;
      let before = JSON.stringify(p);
      p.catalogKey = e.key;
      // Cele două „Maner BRC 38” fără denumire primesc observația din lista de prețuri (CPP, ELE).
      alias && (p.name = e.name);
      p.closureKind ??= e.kind;
      if (p.standard == null && e.std) {
        p.standard = e.std;
        p.neckMm ??= e.mm;
        p.neck || (p.neck = composeNeck(e.std, e.mm));
      }
      p.boxUnits ??= e.box ?? null;
      p.boxesPerPallet ??= e.pallet ?? null;
      addNote(p, e.note);
      // Fabricat / cumpărat: doar dacă produsul nu are deja o alegere sau un preț de achiziție.
      p.model == null && !hasPurchaseData(s, p) && (p.model = model);
      p.active || ((p.active = true), rep.activated++);
      JSON.stringify(p) !== before && (rep.completed++, (p.reviewed = false));
    } else {
      p = {
        ...newClosureProduct(e.family),
        name: e.name,
        neck: e.std ? composeNeck(e.std, e.mm) : '',
        standard: e.std,
        neckMm: e.mm,
        closureKind: e.kind,
        model,
        boxUnits: e.box ?? null,
        boxesPerPallet: e.pallet ?? null,
        note: e.note || '',
        catalogKey: e.key,
        reviewed: false,
      };
      s.products.push(p);
      used.add(p);
      rep.added++;
      rep.addedNames.push(p.name);
    }
    colors && addColors(s, rep, p, e.colors, e.key);
  }
  return rep;
}

/** Grupa (familia flexibilă) din catalog: cea existentă (după identificator sau denumire) sau una nouă. */
function ensureFlexGroup(fs, g, rep) {
  let f = fs.families.find((x) => x.id === g.id) || fs.families.find((x) => fold(x.name) === fold(g.name));
  if (f) return f;
  let src =
      fs.families.find((x) => x.id === g.from && x.geometry === g.geometry) ||
      fs.families.find((x) => x.geometry === g.geometry) ||
      fs.families[0],
    n = structuredClone(src);
  Object.assign(n, { id: g.id, name: g.name, geometry: g.geometry, units: [...g.units], active: true });
  // Traseul, minimele, ambalarea, paletul și adaosurile se preiau din familia de pornire; dimensiunile implicite
  // sunt ale geometriei grupei.
  src.geometry !== g.geometry && (n.defaults = createFlexDefaults(g.geometry));
  fs.families.push(n);
  rep.groups++;
  return n;
}

/** Ambalaje flexibile: grupele și produsele din catalogul de folii și din catalogul de saci, cu culorile lor. */
export function applyFlexCatalog(s) {
  let rep = report();
  s.flexSettings ??= seedFlexSettings(s);
  s.segmentTiers ??= createSegmentTiers();
  let fs = s.flexSettings,
    groups = Object.fromEntries(FLEX_GROUPS.map((g) => [g.id, ensureFlexGroup(fs, g, rep)])),
    pool = s.products.filter((p) => p.family === FLEX_FAMILY && !p.colorOf),
    byKey = new Map(pool.filter((p) => p.catalogKey).map((p) => [p.catalogKey, p])),
    used = new Set(byKey.values());
  for (let e of FLEX_CATALOG) {
    let fam = groups[e.group],
      p = byKey.get(e.key) || pool.find((x) => !used.has(x) && !x.catalogKey && nameKey(x.name) === nameKey(e.name));
    if (p) {
      used.add(p);
      rep.found++;
      let before = JSON.stringify(p);
      p.catalogKey = e.key;
      addNote(p, e.note);
      p.active || ((p.active = true), rep.activated++);
      JSON.stringify(p) !== before && rep.completed++;
    } else {
      let mats = fs.materials.some((m) => m.id === e.materialId)
          ? [{ materialId: e.materialId, pct: 1 }]
          : structuredClone(fam.defaults?.materials || [{ materialId: fs.materials[0]?.id, pct: 1 }]),
        base = newFlexProduct(s, fam.id),
        flex = {
          ...structuredClone(fam.defaults || createFlexDefaults(fam.geometry)),
          familyId: fam.id,
          materials: mats,
          printed: false,
          colors: null,
          madeToOrder: false,
          recipeId: null,
          ...(e.perKg ? { perKg: true, rollKg: e.rollKg } : e.cfg),
        };
      delete flex.priceFromId;
      e.perKg || delete flex.perKg;
      p = {
        ...base,
        name: e.name,
        unit: 'kg',
        flexCategoryId: fam.id,
        flex,
        note: e.note || '',
        catalogKey: e.key,
        reviewed: false,
      };
      // Verificare: dimensiunile trebuie să dea un gramaj (altfel produsul nu se adaugă).
      flexGeometry(fs, fam, flex);
      s.products.push(p);
      used.add(p);
      rep.added++;
      rep.addedNames.push(p.name);
    }
    addColors(s, rep, p, e.colors, e.key);
  }
  return rep;
}

function ensureSubcategory(s, family, name) {
  s.subcategories ??= {};
  s.subcategories[family] ??= [];
  let list = s.subcategories[family],
    x = list.find((c) => fold(c.name) === fold(name));
  x || list.push((x = { id: randomId(), name, active: true }));
  return x.id;
}

var hdpeTags = (name) => {
  let k = nameKey(name);
  return ['euro', 'adblue', 'negru'].filter((t) => k.includes(t)).join(',');
};

/** Flacoane și canistre HDPE: fiecare gramaj este un produs (același volum, alt gramaj = mai rigid / mai moale). */
export function applyHdpeCatalog(s) {
  let rep = report(),
    subs = {
      flacon: ensureSubcategory(s, 'hdpe', 'Flacoane HDPE'),
      canistra: ensureSubcategory(s, 'hdpe', 'Canistre HDPE'),
    },
    pool = s.products.filter((p) => p.family === 'hdpe' && !p.colorOf),
    byKey = new Map(pool.filter((p) => p.catalogKey).map((p) => [p.catalogKey, p])),
    used = new Set(byKey.values());
  for (let e of HDPE_CATALOG) {
    let can = e.kind === 'canistra',
      tags = hdpeTags(e.name),
      p =
        byKey.get(e.key) ||
        pool.find(
          (x) =>
            !used.has(x) &&
            !x.catalogKey &&
            Number(x.volumeMl) === e.volumeMl &&
            Math.abs(Number(x.grams) - e.grams) < 0.01 &&
            /canistr/.test(fold(x.name)) === can &&
            hdpeTags(x.name) === tags,
        ),
      note = `Oferta 2026: ${String(e.exw).replace('.', ',')} lei EXW · ${String(e.dap).replace('.', ',')} lei DAP Iași (fără TVA / buc)`;
    if (p) {
      used.add(p);
      rep.found++;
      let before = JSON.stringify(p);
      p.catalogKey = e.key;
      p.subcategoryId ??= subs[e.kind];
      addNote(p, note);
      p.active || ((p.active = true), rep.activated++);
      JSON.stringify(p) !== before && rep.completed++;
      continue;
    }
    s.products.push({
      id: randomId(),
      productionMode: 'fixed',
      name: e.name,
      family: 'hdpe',
      subcategoryId: subs[e.kind],
      unit: 'buc',
      neck: '',
      grams: e.grams,
      volumeMl: e.volumeMl,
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
      packagingFlags: { bag: true, tray: false, stretch: true, pallet: false },
      packagingCost: null,
      acquisition: null,
      materialEurKg: null,
      retailCap: null,
      retailHandle: 0,
      includePallet: false,
      active: true,
      reviewed: false,
      note,
      markup: {},
      catalogKey: e.key,
    });
    rep.added++;
    rep.addedNames.push(e.name);
  }
  return rep;
}

export var CATALOG_SECTIONS = [
  {
    id: 'closures',
    title: 'Închideri · capace, mânere, pompițe, triggere',
    text: '36 de produse din lista de prețuri și cele din cataloagele de capace, pompițe și triggere. Capacele și mânerele: fabricate de noi; pompițele, pulverizatoarele și triggerele: cumpărate. Cu bucățile pe cutie și cutiile pe palet din catalog.',
    apply: applyClosureCatalog,
  },
  {
    id: 'flex',
    title: 'Ambalaje flexibile · folii, saci menajeri, pungi',
    text: 'Grupele (mini role, tub de carton, UV, stretch, huse de palet, saci menajeri pe rolă, pungi alimentare la set) și produsele lor, cu dimensiuni, grosime, bucăți pe rolă / set și culori. Unitățile grupei: folii pe tub — doar kg; mini role, stretch, saci — rolă și kg; pungi — set și kg.',
    apply: applyFlexCatalog,
  },
  {
    id: 'hdpe',
    title: 'Flacoane și canistre HDPE',
    text: 'Fiecare volum cu gramajele lui (fiecare gramaj = produs separat), în subcategoriile Flacoane HDPE și Canistre HDPE. Utilajul îl legi tu; materia primă vine din rețeta familiei. Prețurile din ofertă (DAP Iași) sunt în Politică comercială → Adaos din prețul dorit.',
    apply: applyHdpeCatalog,
  },
];

function previewOf(state, sec, opts) {
  try {
    let s = structuredClone(state);
    return sec.apply(s, opts);
  } catch (e) {
    return { error: e.message };
  }
}

function ReportLine({ r }) {
  if (!r) return null;
  if (r.error) return <small className="flex-warn">{r.error}</small>;
  let parts = [
    r.groups ? r.groups + ' grupe noi' : '',
    r.added ? r.added + ' produse noi' : '',
    r.found ? r.found + ' existau deja' + (r.completed ? ' (' + r.completed + ' se completează)' : '') : '',
    r.activated ? r.activated + ' se reactivează' : '',
    r.colors ? r.colors + ' culori' : '',
  ].filter(Boolean);
  return <small className="catalog-report">{parts.length ? parts.join(' · ') : 'Totul este deja în platformă.'}</small>;
}

export function CatalogImportPanel({ state, edit, locked }) {
  let [open, setOpen] = React.useState(false),
    [closureColors, setClosureColors] = React.useState(false),
    previews = React.useMemo(
      () =>
        open
          ? Object.fromEntries(
              CATALOG_SECTIONS.map((sec) => [
                sec.id,
                previewOf(state, sec, sec.id === 'closures' ? { colors: closureColors } : undefined),
              ]),
            )
          : {},
      [open, state, closureColors],
    ),
    run = (sec) => {
      let rep = null;
      edit((s) => {
        rep = sec.apply(s, sec.id === 'closures' ? { colors: closureColors } : undefined);
      });
      rep &&
        toast.success(
          sec.title.split(' · ')[0] +
            ': ' +
            [rep.groups && rep.groups + ' grupe', rep.added + ' produse noi', rep.colors && rep.colors + ' culori']
              .filter(Boolean)
              .join(', ') +
            '. Verifică și apasă „Salvează modificările”.',
        );
    };
  return (
    <>
      <Button variant="outline" disabled={locked} onClick={() => setOpen(true)} data-catalog-import>
        <LayersIcon size={16} />
        Din cataloage
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="admin-dialog catalog-dialog" autoPrimary={false} data-catalog-dialog>
          <DialogHeader>
            <DialogTitle>Produse din cataloage</DialogTitle>
            <DialogDescription>
              Adaugă produsele din cataloagele ELECTRIC. Ce există deja se completează (nu se dublează); prețurile,
              furnizorii, rețetele și utilajele le completezi tu. Rămâne în ciornă până la „Salvează modificările”.
            </DialogDescription>
          </DialogHeader>
          <div className="catalog-sections">
            {CATALOG_SECTIONS.map((sec) => {
              let r = previews[sec.id],
                nothing = r && !r.error && !r.added && !r.completed && !r.activated && !r.colors && !r.groups;
              return (
                <section key={sec.id} className="catalog-section" data-catalog-section={sec.id}>
                  <div>
                    <h3>{sec.title}</h3>
                    <p className="muted">{sec.text}</p>
                    {sec.id === 'closures' && (
                      <CheckboxField checked={closureColors} onChange={setClosureColors}>
                        Și culorile din catalog (fiecare culoare = produs, același preț)
                      </CheckboxField>
                    )}
                    <ReportLine r={r} />
                  </div>
                  <Button
                    size="sm"
                    disabled={locked || !r || !!r.error || nothing}
                    onClick={() => run(sec)}
                    data-catalog-apply={sec.id}
                  >
                    {nothing ? 'Adăugate' : 'Adaugă'}
                  </Button>
                </section>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// 2.15.0 · Legăturile dintre datele ediției: cine trimite la ce (rețetă → materie primă, produs → utilaj etc.).
// Regula: ce este folosit nu se poate șterge. O modificare care ar rupe o legătură nu se aplică (editarea ediției),
// iar butoanele de ștergere arată unde e folosit elementul. Serverul face aceeași verificare la salvare
// (lib/integrity.php), deci regula nu se poate ocoli.
import { familyNames } from '../lib/format';

export var REF_LABELS = {
  flexMaterial: 'materia primă',
  flexFamily: 'familia flexibilă',
  recipe: 'rețeta',
  machine: 'utilajul',
  machineCategory: 'categoria de utilaje',
  machineGroup: 'familia de utilaje',
  preform: 'preforma',
  supplier: 'furnizorul',
  cap: 'capacul',
  county: 'județul',
  category: 'familia de produse',
  product: 'produsul',
  purchaseOffer: 'oferta de achiziție',
  materialRef: 'materia primă de referință',
  closureMaterial: 'materia primă pentru capace',
};

var q = (s) => '„' + (s || '—') + '”';

function preformLabel(f) {
  return (
    'preforma ' +
    q([f.neck, f.grams != null ? String(f.grams).replace('.', ',') + ' g' : ''].filter(Boolean).join(' · '))
  );
}

/** Toate legăturile din ediție: { kind, id, owner } — „owner” trimite la elementul (kind, id). */
export function references(s) {
  let out = [],
    add = (kind, id, owner) => typeof id === 'string' && id !== '' && out.push({ kind, id, owner }),
    fs = s.flexSettings,
    products = s.products || [],
    byId = Object.fromEntries(products.map((p) => [p.id, p]));
  if (fs) {
    for (let r of fs.recipes || []) {
      let o = 'rețeta ' + q(r.name);
      for (let m of r.materials || []) add('flexMaterial', m.materialId, o);
      for (let f of r.families || []) add('flexFamily', f, o);
    }
    for (let f of fs.families || []) {
      let o = 'familia flexibilă ' + q(f.name);
      for (let m of f.defaults?.materials || []) add('flexMaterial', m.materialId, o);
      for (let st of f.route || []) {
        add('machine', st.machineId, o + ' (traseul de producție)');
        add('machineGroup', st.machineGroupId, o + ' (traseul de producție)');
      }
    }
  }
  // 2.22.0: utilajele din familiile de utilaje.
  for (let g of s.machineGroups || [])
    for (let mid of g.machineIds || []) add('machine', mid, 'familia de utilaje ' + q(g.name));
  for (let p of products) {
    let o = 'produsul ' + q(p.name);
    add('category', p.family, o);
    add('preform', p.preformId, o);
    add('cap', p.capId, o);
    add('machine', p.machineId, o);
    add('machineGroup', p.machineGroupId, o);
    add('purchaseOffer', p.purchaseOfferId, o);
    // 2.27.0: produsul de bază al unei culori.
    add('product', p.colorOf, o + ' (culoare)');
    if (p.flex) {
      add('flexFamily', p.flex.familyId, o);
      add('recipe', p.flex.recipeId, o);
      for (let m of p.flex.materials || []) add('flexMaterial', m.materialId, o);
      for (let st of p.flex.route || []) {
        add('machine', st.machineId, o + ' (traseul de producție)');
        add('machineGroup', st.machineGroupId, o + ' (traseul de producție)');
      }
      add('product', p.flex.priceFromId, o + ' (prețul pe kg)');
    }
    if (s.closureSettings && ['closures', 'dosing'].includes(p.family) && !p.recipeId)
      add('closureMaterial', p.materialId, o);
    // 2.16.0: rețeta din lista comună (Flacoane PE/PP, Injecție) și capacul borcanului din Injecție.
    p.flex || add('recipe', p.recipeId, o);
    add('product', p.capProductId, o + ' (capacul borcanului)');
  }
  for (let [k, c] of Object.entries(s.categories || {}))
    add(
      'recipe',
      c.recipeId,
      'familia de produse ' + q(familyNames[k] || c.name || k) + ' (rețeta implicită)',
    );
  for (let c of s.retailAccessories?.caps || [])
    add('product', c.productId, 'capacul implicit la persoane fizice pentru ' + q(c.standard));
  for (let h of s.retailAccessories?.handles || [])
    add('product', h.productId, 'mânerul la persoane fizice pentru ' + h.diameter + ' mm');
  for (let f of s.preforms || []) {
    add('supplier', f.supplierId, preformLabel(f));
    add('supplier', f.preferredSupplierId, preformLabel(f) + ' (furnizorul preferat)');
  }
  let preforms = Object.fromEntries((s.preforms || []).map((f) => [f.id, f]));
  for (let o of s.preformOffers || []) {
    let f = preforms[o.preformId];
    add('preform', o.preformId, 'oferta unui furnizor de preforme');
    add('supplier', o.supplierId, f ? preformLabel(f) + ' (oferta furnizorului)' : 'oferta unei preforme');
  }
  if (s.machineCategories)
    for (let m of s.machines || []) add('machineCategory', m.categoryId, 'utilajul ' + q(m.name));
  for (let l of s.localities || []) add('county', l.countyId, 'localitatea ' + q(l.name));
  for (let r of s.productionRules || []) add('machine', r.machineId, 'regula de fabricație ' + q(r.name));
  for (let o of s.purchaseOffers || []) {
    let p = byId[o.productId],
      own = 'oferta de achiziție ' + q(p?.name || o.productId);
    add('product', o.productId, own);
    add('materialRef', o.rule?.materialRef, own + ' (indexarea)');
  }
  for (let r of s.purchaseRules || []) add('materialRef', r.materialRef, 'regula de indexare ' + q(r.scope));
  for (let key of Object.keys(s.policyOverrides || {})) {
    let [county, family] = key.split(':');
    add('county', county, 'adaosurile pe județ');
    add('category', family, 'adaosurile pe județ');
  }
  return out;
}

/** Elementele existente, pe tip (pentru verificarea legăturilor și pentru nume). */
export function targets(s) {
  let fs = s.flexSettings,
    cs = s.closureSettings,
    ids = (rows) => new Map((rows || []).map((r) => [r.id, r.name ?? r.code ?? r.id])),
    materialRefs = new Map();
  for (let m of s.materialIndices || []) materialRefs.set('index:' + m.id, m.name);
  for (let m of fs?.materials || []) materialRefs.set('flex:' + m.id, m.name);
  for (let m of cs?.materials || []) materialRefs.set('closure:' + m.id, m.name);
  cs && materialRefs.set('closure:masterbatch', 'Masterbatch');
  for (let k of Object.keys(s.categories || {}))
    materialRefs.set('category:' + k, 'materia primă a familiei ' + k);
  return {
    flexMaterial: ids(fs?.materials),
    flexFamily: ids(fs?.families),
    recipe: ids(fs?.recipes),
    machine: ids(s.machines),
    machineCategory: ids(s.machineCategories),
    machineGroup: ids(s.machineGroups),
    preform: new Map(
      (s.preforms || []).map((f) => [f.id, [f.neck, f.grams + ' g'].filter(Boolean).join(' · ')]),
    ),
    supplier: new Map((s.suppliers || []).map((x) => [x.id, x.shortName || x.name])),
    cap: ids(s.caps),
    county: ids(s.counties),
    category: new Map(Object.entries(s.categories || {}).map(([k, c]) => [k, c.name || k])),
    product: ids(s.products),
    purchaseOffer: ids(s.purchaseOffers),
    materialRef: materialRefs,
    closureMaterial: ids(cs?.materials),
  };
}

/** Legăturile rupte: elementul la care trimit nu (mai) există. */
export function referenceIssues(s) {
  let t = targets(s);
  return references(s)
    .filter((r) => !t[r.kind]?.has(r.id))
    .map((r) => ({ ...r, key: r.kind + '|' + r.id + '|' + r.owner }));
}

/** Legăturile rupte de o modificare (cele care nu existau înainte). */
export function newReferenceIssues(before, after) {
  let old = new Set(referenceIssues(before).map((r) => r.key));
  return referenceIssues(after).filter((r) => !old.has(r.key));
}

/** Mesajul pentru utilizator: ce nu se poate șterge și unde e folosit. */
export function describeReferenceIssues(issues, before) {
  let t = targets(before),
    groups = new Map();
  for (let r of issues) {
    let k = r.kind + '|' + r.id;
    groups.has(k) || groups.set(k, { ...r, owners: [] });
    groups.get(k).owners.push(r.owner);
  }
  return [...groups.values()]
    .slice(0, 3)
    .map((g) => {
      let name = t[g.kind]?.get(g.id),
        owners = [...new Set(g.owners)],
        where = owners.slice(0, 4).join(', ') + (owners.length > 4 ? ' și încă ' + (owners.length - 4) : '');
      return name != null
        ? 'Nu se poate șterge ' +
            REF_LABELS[g.kind] +
            ' ' +
            q(name) +
            ': apare în ' +
            where +
            '. Schimbă întâi legătura de acolo.'
        : 'Legătură către ' + REF_LABELS[g.kind] + ' inexistentă în ' + where + '.';
    })
    .join(' ');
}

/** Unde este folosit un element (pentru butoanele de ștergere): lista de texte, goală dacă nu e folosit. */
export function usedBy(s, kind, id) {
  return [
    ...new Set(
      references(s)
        .filter((r) => r.kind === kind && r.id === id)
        .map((r) => r.owner),
    ),
  ];
}

/** Textul scurt pentru butonul de ștergere oprit. */
export function usedByTitle(list, what = 'Nu se poate șterge: apare în') {
  return list.length
    ? what +
        ' ' +
        list.slice(0, 5).join(', ') +
        (list.length > 5 ? ' și încă ' + (list.length - 5) : '') +
        '.'
    : undefined;
}

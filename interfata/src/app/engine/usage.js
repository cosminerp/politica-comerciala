// Legătura inversă materie primă → unde se folosește (rețete, familii, produse, preforme).
// Calcul local, din starea ediției; reperele configurate ale clienților vin de la server (client/material-usage).
import { CLOSURE_FAMILIES } from './closures';
import { productRecipeId } from './recipes';
import { familyNames } from '../lib/format';

var share = (list, id) =>
  (list || []).filter((m) => m.materialId === id).reduce((s, m) => s + (m.pct || 0), 0);

/** Materie primă din lista comună: rețete, familii flexibile (amestecul implicit) și produse (toate secțiile). */
export function flexMaterialUsage(state, materialId) {
  let fs = state.flexSettings;
  if (!fs) return { recipes: [], families: [], products: [], total: 0 };
  let famName = (id) => fs.families.find((f) => f.id === id)?.name || '',
    recipeName = (id) => (fs.recipes || []).find((r) => r.id === id)?.name || null,
    recipes = (fs.recipes || [])
      .map((r) => ({
        id: r.id,
        name: r.name,
        pct: share(r.materials, materialId),
        active: r.active !== false,
      }))
      .filter((x) => x.pct > 0),
    families = fs.families
      .map((f) => ({ id: f.id, name: f.name, pct: share(f.defaults?.materials, materialId) }))
      .filter((x) => x.pct > 0),
    products = (state.products || [])
      // 2.27.0: culorile folosesc materia primă a produsului de bază (nu se numără de două ori).
      .filter((p) => p.flex && !p.colorOf)
      .map((p) => ({
        id: p.id,
        name: p.name,
        group: famName(p.flex.familyId),
        pct: share(p.flex.materials, materialId),
        recipe: p.flex.recipeId ? recipeName(p.flex.recipeId) : null,
        active: p.active !== false,
        // Cumpărat: compoziția dă doar gramajul (densitatea), nu costul.
        purchased: (p.model || state.categories?.[p.family]?.model) === 'purchase',
      }))
      .filter((x) => x.pct > 0);
  // 2.16.0: lista comună — și flacoanele PE/PP și reperele din Injecție care folosesc o rețetă cu materialul.
  for (let p of state.products || []) {
    if (p.flex || p.colorOf) continue;
    let rid = CLOSURE_FAMILIES.includes(p.family) ? p.recipeId : productRecipeId(state, p),
      r = rid ? (fs.recipes || []).find((x) => x.id === rid) : null,
      pct = r ? share(r.materials, materialId) : 0;
    pct > 0 &&
      products.push({
        id: p.id,
        name: p.name,
        group: familyNames[p.family] || p.family,
        pct,
        recipe: r.name,
        active: p.active !== false,
        purchased: (p.model || state.categories?.[p.family]?.model) === 'purchase',
      });
  }
  products.sort(
    (a, b) =>
      b.active - a.active || a.group.localeCompare(b.group, 'ro') || a.name.localeCompare(b.name, 'ro'),
  );
  return { recipes, families, products, total: recipes.length + families.length + products.length };
}

/** Materie primă pentru capace și mânere: produsele fabricate (injecție) care o folosesc. */
export function closureMaterialUsage(state, materialId, isMade) {
  return (state.products || [])
    .filter(
      (p) =>
        !p.colorOf &&
        (materialId === 'masterbatch' ? (p.masterbatchPct ?? 0) > 0 : p.materialId === materialId) &&
        !p.recipeId &&
        isMade(p),
    )
    .map((p) => ({
      id: p.id,
      name: p.name,
      group: p.neck || '',
      pct: materialId === 'masterbatch' ? p.masterbatchPct : null,
      active: p.active !== false,
    }))
    .sort((a, b) => b.active - a.active || a.name.localeCompare(b.name, 'ro'));
}

/** Preformele folosite de produse (materia primă a flacoanelor și borcanelor). */
export function preformUsage(state) {
  let byId = new Map();
  for (let p of state.products || []) {
    if (!p.preformId) continue;
    let list = byId.get(p.preformId) || [];
    list.push({
      id: p.id,
      name: p.name,
      group: p.family === 'jars' ? 'Borcane' : 'Flacoane',
      active: p.active !== false,
    });
    byId.set(p.preformId, list);
  }
  return (state.preforms || [])
    .filter((f) => byId.has(f.id))
    .map((f) => ({
      id: f.id,
      name: [f.neck, f.grams != null ? String(f.grams).replace('.', ',') + ' g' : '', f.color]
        .filter(Boolean)
        .join(' · '),
      suppliers: (state.preformOffers || []).filter((o) => o.preformId === f.id && o.active).length,
      products: byId.get(f.id).sort((a, b) => b.active - a.active || a.name.localeCompare(b.name, 'ro')),
    }))
    .sort((a, b) => b.products.filter((x) => x.active).length - a.products.filter((x) => x.active).length);
}

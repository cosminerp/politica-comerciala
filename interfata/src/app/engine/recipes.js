import { lenientMissing } from './lenient';
// 2.16.0 · Lista comună de materii prime și rețete (Ambalaje flexibile, Flacoane PE/PP, Injecție).
// Materiile prime (densitate + €/kg) și rețetele (procente de masă) sunt aceleași pentru toate secțiile;
// fiecare rețetă poate fi limitată la anumite secții (gol = toate). Serverul are aceleași reguli în lib/recipes.php.

export var RECIPE_SECTIONS = ['film', 'blow', 'injection'];

var need = (v, label, positive = false) => {
    if (v == null || !Number.isFinite(v) || v < 0 || (positive && v <= 0)) {
      let z = lenientMissing(v, label, positive);
      if (z != null) return z;
      throw Error(`Completează ${label}.`);
    }
    return v;
  },
  share = (v, label) => {
    if (v == null || !Number.isFinite(v) || v < 0 || v > 1) throw Error(`Completează ${label} (0–100%).`);
    return v;
  };

/** Secțiile în care se folosește rețeta (lista goală = toate). */
export var recipeSections = (r) => (r?.sections?.length ? r.sections : RECIPE_SECTIONS);

export function recipeById(state, id) {
  return id ? (state.flexSettings?.recipes || []).find((r) => r.id === id) || null : null;
}

/** Rețetele active pentru o secție (pentru listele de alegere); `keep`: rețeta aleasă deja rămâne în listă. */
export function recipesForSection(state, section, keep = null) {
  return (state.flexSettings?.recipes || []).filter(
    (r) => r.id === keep || (r.active !== false && recipeSections(r).includes(section)),
  );
}

/**
 * Prețul rețetei în €/kg: Σ procent × preț materie primă. Procentele trebuie să însumeze 100%.
 * (Aceeași ordine a operațiilor ca la amestecul flexibilelor, deci aceleași rezultate.)
 */
export function recipeEurKg(state, id) {
  let fs = state.flexSettings,
    r = recipeById(state, id);
  if (!r) throw Error('Rețeta de materii prime aleasă nu mai există.');
  if (!r.materials?.length) throw Error('Rețeta „' + r.name + '” nu are materii prime.');
  let total = 0,
    price = 0;
  for (let m of r.materials) {
    let def = (fs.materials || []).find((x) => x.id === m.materialId);
    if (!def) throw Error('Rețeta „' + r.name + '” folosește o materie primă inexistentă.');
    let w = share(m.pct, 'procentul din ' + def.name);
    total += w;
    price += w * need(def.eurKg, 'prețul ' + def.name + ' (€/kg)', true);
  }
  if (Math.abs(total - 1) > 1e-6)
    throw Error('Procentele rețetei „' + r.name + '” trebuie să însumeze 100%.');
  return price;
}

/**
 * Rețeta unui flacon suflat (Flacoane PE/PP): a produsului; altfel, dacă produsul nu are nici preț propriu €/kg,
 * rețeta implicită a familiei. La injecție rețeta se alege pe fiecare produs (closureMaterialCost).
 */
export function productRecipeId(state, p) {
  return p.recipeId || (p.materialEurKg == null ? state.categories?.[p.family]?.recipeId : null) || null;
}

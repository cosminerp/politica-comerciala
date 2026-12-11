// 2.27.0 · Culori: fiecare culoare este un produs (se ofertează, se comandă, apare în portal), dar prețul este al
// produsului de bază — aceeași valoare pentru orice culoare (spre deosebire de PET, unde preforma poate schimba
// prețul). Produsul-culoare păstrează o copie a câmpurilor bazei (aceeași formă ca orice produs), sincronizată la
// fiecare modificare; prețul, costurile și furnizorul se iau întotdeauna din bază (aceeași regulă în lib/engine.php).

export var COLOR_FAMILIES = ['closures', 'dosing', 'film'];
// Câmpurile proprii culorii; restul vin din produsul de bază.
var OWN = new Set(['id', 'colorOf', 'color', 'active', 'catalogKey']);

export var isColorVariant = (p) => !!p?.colorOf;

export function colorName(base, color) {
  return (base.name + ' · ' + color).slice(0, 250);
}

/** Produsul de bază al unei culori (sau produsul însuși). */
export function colorBase(state, p) {
  if (!p?.colorOf) return p;
  let b = (state.products || []).find((x) => x.id === p.colorOf);
  if (!b) throw Error('Produsul de bază al culorii „' + p.name + '” nu mai există.');
  if (b.colorOf) throw Error('Produsul de bază al culorii „' + p.name + '” este tot o culoare.');
  return b;
}

/** Produsul folosit la preț: baza, inactivă dacă oricare dintre ele este inactivă. */
export function priceSource(state, p) {
  if (!p?.colorOf) return p;
  let b = colorBase(state, p);
  return b.active && p.active ? b : { ...b, active: false };
}

export function colorsOf(state, baseId) {
  return (state.products || []).filter((p) => p.colorOf === baseId);
}

/** Copia câmpurilor bazei în culoare (denumirea = baza · culoarea). Fără furnizorul activ (prețul e al bazei). */
function copyFromBase(v, b) {
  for (let k of Object.keys(v)) OWN.has(k) || k in b || delete v[k];
  for (let [k, val] of Object.entries(b)) OWN.has(k) || (v[k] = structuredClone(val));
  v.name = colorName(b, v.color || 'culoare');
  v.purchaseOfferId = null;
}

/**
 * La fiecare modificare: culorile urmează baza. O culoare fără bază validă (bază ștearsă / tot culoare / altă familie)
 * devine produs obișnuit, ca să nu se piardă nimic.
 */
export function syncColorVariants(s) {
  let byId = null;
  for (let v of s.products || []) {
    if (!v.colorOf) continue;
    byId ??= new Map(s.products.map((p) => [p.id, p]));
    let b = byId.get(v.colorOf);
    if (!b || b.colorOf || b.family !== v.family || !COLOR_FAMILIES.includes(b.family)) {
      ((v.colorOf = null), (v.color = null));
      continue;
    }
    copyFromBase(v, b);
  }
  return s;
}

var fold = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Culoare nouă pentru un produs (aceeași culoare de două ori = aceeași variantă, reactivată). */
export function addColorVariant(s, baseId, color, id, catalogKey = null) {
  let b = s.products.find((p) => p.id === baseId),
    name = String(color || '').trim().slice(0, 60);
  if (!b || b.colorOf) throw Error('Alege produsul de bază.');
  if (!COLOR_FAMILIES.includes(b.family)) throw Error('Culorile se adaugă la închideri și ambalaje flexibile.');
  if (!name) throw Error('Scrie culoarea.');
  let same = colorsOf(s, baseId).find((v) => fold(v.color) === fold(name));
  if (same) return ((same.active = true), same.id);
  if (s.products.some((p) => p.id === id)) throw Error('Identificator deja folosit.');
  let v = { id, colorOf: baseId, color: name, active: true, catalogKey };
  copyFromBase(v, b);
  v.reviewed = false;
  s.products.push(v);
  return id;
}

/** Culorile sugerate (din catalog) care nu există încă la produs. */
export function missingColors(state, p, suggested) {
  let have = new Set(colorsOf(state, p.id).map((v) => fold(v.color)));
  return (suggested || []).filter((c) => !have.has(fold(c)));
}

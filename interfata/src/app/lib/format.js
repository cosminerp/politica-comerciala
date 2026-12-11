import { roNumberFormat } from '../../lib/intl.js';
export var segmentNames = {
    representative: 'Reprezentant',
    distributor: 'Distribuitor',
    large: 'Producător mare',
    medium: 'Producător mediu',
    small: 'Producător mic',
    retail: 'Persoană fizică',
  },
  // 2.16.0: denumirile familiilor și ale secțiilor se pot schimba (ediția: familyLabels / sectionLabels).
  // Obiectele de mai jos se actualizează pe loc (applyLabels), deci toate paginile folosesc numele curente.
  DEFAULT_FAMILY_NAMES = {
    pet: 'Flacoane PET',
    jars: 'Borcane PET',
    closures: 'Capace & mânere',
    dosing: 'Pompițe & triggere',
    hdpe: 'Flacoane PE/PP',
    film: 'Ambalaje flexibile',
  },
  familyNames = { ...DEFAULT_FAMILY_NAMES },
  familyOptions = Object.entries(familyNames).map(([value, label]) => ({ value, label })),
  // Secțiile de producție: fiecare cu familiile ei de produse.
  SECTIONS = [
    { key: 'film', families: ['film'] },
    { key: 'pet', families: ['pet', 'jars'] },
    { key: 'blow', families: ['hdpe'] },
    { key: 'injection', families: ['closures', 'dosing'] },
  ],
  DEFAULT_SECTION_NAMES = {
    film: 'Ambalaje flexibile',
    pet: 'Flacoane PET',
    blow: 'Flacoane PE/PP',
    injection: 'Injecție',
  },
  sectionNames = { ...DEFAULT_SECTION_NAMES },
  sectionOf = (family) => SECTIONS.find((x) => x.families.includes(family))?.key || null,
  formatNumber = (e, t = 2) => roNumberFormat(t, t).format(e),
  formatLei = (e, t = 4) => `${formatNumber(e, t)} lei`,
  formatVolumeText = (e) =>
    e
      .replace(/(\d+(?:[.,]\d+)?)\s*ml\b/g, (e, t) => {
        let n = Number(t.replace(',', '.'));
        return n >= 1e3 ? roNumberFormat(undefined, 3).format(n / 1e3) + 'L' : t + 'ml';
      })
      .replace(/(\d)\s+(mm|L)\b/g, '$1$2'),
  formatNeckLabel = (e) => (/^105\s*mm$/i.test(e.trim()) ? 'Borcan 105mm' : formatVolumeText(e));
export async function apiRequest(e, t) {
  let n = await fetch('api/' + e, {
      method: t === void 0 ? 'GET' : 'POST',
      headers:
        t === void 0
          ? void 0
          : {
              'Content-Type': 'application/json',
            },
      body: t === void 0 ? void 0 : JSON.stringify(t),
      cache: 'no-store',
    }),
    r = await n.json();
  if (!n.ok) {
    // 2.15.0: sesiunea expirată se anunță aplicației (fereastra de reautentificare), nu doar mesajul erorii.
    n.status === 401 &&
      !['login', 'setup', 'logout'].includes(e) &&
      window.dispatchEvent(new CustomEvent('electric-session-expired', { detail: { path: e } }));
    throw Object.assign(Error(r.error || 'Operațiunea nu a reușit.'), {
      status: n.status,
    });
  }
  return r;
}

/** 2.16.0: cheia închiderii alese la persoane fizice, în harta ambalărilor din ofertare (acc:<produs>). */
export var ACC_PREFIX = 'acc:';
/** 2.19.0: numărul cu substantivul la singular sau plural („1 utilaj”, „3 utilaje”). */
export var plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

/** 2.18.0: familiile flexibile (Folii, Saci, Pungi, Sacoșe…), pentru submeniul „Produse → Ambalaje flexibile”. */
export var flexFamilyList = [];
export function applyFlexFamilies(state) {
  let list = (state?.flexSettings?.families || []).map((f) => ({ id: f.id, name: f.name }));
  flexFamilyList.splice(0, flexFamilyList.length, ...list);
}

/**
 * 2.19.0: subcategoriile familiilor (organizare; prețul rămâne pe familie). Ediția: state.subcategories[familie] =
 * [{ id, name, active }]; agenții le primesc în data.labels.subcategories. Ambalajele flexibile folosesc familiile lor.
 */
export var subcategoryLists = {};
export function subcategoriesOf(state, family) {
  return ((state?.subcategories || subcategoryLists)[family] || []).filter((x) => x.active !== false);
}
export function subcategoryName(family, id) {
  return (subcategoryLists[family] || []).find((x) => x.id === id)?.name || '';
}

/** 2.16.0: aplică denumirile din ediție (sau din răspunsul serverului) peste cele implicite. */
export function applyLabels(labels) {
  let subs = labels?.subcategories || {};
  for (let k of Object.keys(subcategoryLists)) delete subcategoryLists[k];
  for (let [k, v] of Object.entries(subs)) subcategoryLists[k] = (v || []).filter((x) => x.active !== false);
  let fam = labels?.familyLabels || labels?.families || {},
    sec = labels?.sectionLabels || labels?.sections || {};
  for (let k of Object.keys(DEFAULT_FAMILY_NAMES))
    familyNames[k] = (fam[k] || '').trim() || DEFAULT_FAMILY_NAMES[k];
  for (let o of familyOptions) o.label = familyNames[o.value];
  for (let k of Object.keys(DEFAULT_SECTION_NAMES))
    sectionNames[k] = (sec[k] || '').trim() || DEFAULT_SECTION_NAMES[k];
}

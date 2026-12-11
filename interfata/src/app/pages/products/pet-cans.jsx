import { PackageIcon, PlusIcon } from '../../icons';
import { randomId } from '../SalesWizard';

// 2.20.0 · Dozele PET (#202 și #211, 250–600 ml) și capacele lor din aluminiu, pregătite din fișele de prezentare:
// dimensiunile și ambalarea (bucăți / cutie, cutii / palet). Gramajul (preforma) și prețul capacelor se completează
// ulterior; până atunci produsele rămân inactive (fără preț calculat, nu apar la ofertare).

var CANS = [
  [202, 250, 64, 93, 200],
  [202, 300, 64, 110, 165],
  [202, 330, 64, 114, 150],
  [202, 400, 64, 140, 135],
  [202, 450, 64, 158, 120],
  [202, 500, 64, 173, 100],
  [202, 600, 64, 202, 90],
  [211, 250, 68, 82, 200],
  [211, 300, 68, 98, 165],
  [211, 330, 68, 106, 150],
  [211, 400, 68, 123, 135],
  [211, 450, 68, 139, 120],
  [211, 500, 68, 154, 100],
  [211, 600, 68, 175, 90],
];
var LIDS = [
  ['202', 'EPE', 'Easy Peel End – cu membrană care se dezlipește, fără inel'],
  ['202', 'FA', 'Full Aperture – cu inel de tragere, deschidere completă'],
  ['202', 'SOT', 'Stay-On-Tab – cu cheiță care rămâne atașată'],
  ['211', 'EPE', 'Easy Peel End – cu membrană care se dezlipește, fără inel'],
  ['211', 'FA', 'Full Aperture – cu inel de tragere, deschidere completă'],
];
var BOXES = 30;
export var CAN_SUB = 'Doze PET';
export var LID_SUB = 'Capace aluminiu pentru doze';

var canId = ([s, v]) => 'can-' + s + '-' + v,
  lidId = ([s, k]) => 'lid-' + s + '-' + k.toLowerCase();

function base(id, name, family) {
  return {
    id,
    name,
    family,
    unit: 'buc',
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
    truckUnits: null,
    packaging: 'manual',
    packagingCost: null,
    acquisition: null,
    materialEurKg: null,
    retailCap: null,
    retailHandle: 0,
    includePallet: false,
    active: false,
    reviewed: false,
    note: '',
    markup: {},
    packagingFlags: { bag: false, tray: false, stretch: true, pallet: false },
    productionMode: 'fixed',
  };
}

/** Produsele care lipsesc din ediție (după id), pentru bandă. */
export function missingCans(state) {
  let ids = new Set((state.products || []).map((p) => p.id));
  return {
    cans: CANS.filter((c) => !ids.has(canId(c))),
    lids: LIDS.filter((l) => !ids.has(lidId(l))),
  };
}

function subcategory(s, family, name) {
  s.subcategories = { ...(s.subcategories || {}) };
  let list = [...(s.subcategories[family] || [])],
    hit = list.find((x) => x.name.trim().toLowerCase() === name.toLowerCase());
  if (!hit) {
    hit = { id: randomId(), name, active: true };
    list.push(hit);
  }
  s.subcategories[family] = list;
  return hit.id;
}

/** Adaugă în ediția de lucru dozele și capacele care lipsesc (inactive, fără gramaj și fără preț). */
export function addPetCans(s) {
  let miss = missingCans(s),
    canSub = miss.cans.length ? subcategory(s, 'pet', CAN_SUB) : null,
    lidSub = miss.lids.length ? subcategory(s, 'closures', LID_SUB) : null;
  for (let c of miss.cans) {
    let [std, vol, dia, h, perBox] = c,
      id = canId(c);
    s.products.push({
      ...base(id, 'Doză PET ' + vol + ' ml #' + std, 'pet'),
      neck: '#' + std,
      volumeMl: vol,
      packUnits: perBox,
      unitsPerPallet: perBox * BOXES,
      petGroupId: id,
      petUsual: true,
      subcategoryId: canSub,
      note:
        'Doză PET cristalin transparent, închidere #' +
        std +
        ' (capac din aluminiu, sertizat) · ø ' +
        dia +
        ' × ' +
        h +
        ' mm · ' +
        perBox +
        ' buc/cutie, ' +
        BOXES +
        ' cutii/palet (' +
        (perBox * BOXES).toLocaleString('ro-RO') +
        ' buc/palet), europalet 120 × 80 cm. ' +
        'De completat: gramajul (preforma #' +
        std +
        '), utilajul și productivitatea; apoi produsul se activează.',
    });
  }
  for (let l of miss.lids) {
    let [std, kind, desc] = l;
    s.products.push({
      ...base(lidId(l), 'Capac aluminiu #' + std + ' ' + kind, 'closures'),
      model: 'purchase',
      neck: '#' + std,
      closureKind: 'cap',
      standard: '#' + std,
      acquisitionEur1000: null,
      subcategoryId: lidSub,
      note:
        'Capac din aluminiu pentru doza PET #' +
        std +
        ': ' +
        desc +
        '. Produs cumpărat: de completat prețul de achiziție (€ / 1.000 buc), apoi se activează.',
    });
  }
  return miss;
}

/** Banda din Produse: dozele PET pregătite din fișele de prezentare, adăugate la cerere. */
export function PetCansBanner({ state, edit, locked }) {
  let miss = missingCans(state),
    n = miss.cans.length + miss.lids.length;
  if (!n) return null;
  return (
    <div className="panel panel-pad pet-cans-banner" data-pet-cans>
      <PackageIcon size={18} />
      <div>
        <b>Doze PET #202 / #211 pregătite din fișele de prezentare</b>
        <p className="muted">
          {miss.cans.length
            ? miss.cans.length +
              (miss.cans.length === 1 ? ' doză' : ' doze') +
              ' (250–600 ml, cu dimensiunile și ambalarea din fișe)'
            : ''}
          {miss.cans.length && miss.lids.length ? ' și ' : ''}
          {miss.lids.length
            ? miss.lids.length +
              (miss.lids.length === 1 ? ' capac' : ' capace') +
              ' din aluminiu (EPE, FA, SOT)'
            : ''}
          . Intră inactive, în subcategoriile „{CAN_SUB}” și „{LID_SUB}”: completați gramajul (preforma) și
          prețul capacelor, apoi le activați.
        </p>
      </div>
      <button
        type="button"
        className="rec-btn brand"
        disabled={locked}
        onClick={() => edit((s) => addPetCans(s))}
      >
        <PlusIcon size={14} /> Adaugă în ediția de lucru
      </button>
    </div>
  );
}

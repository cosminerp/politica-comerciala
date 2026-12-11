// 2.26.0 · Prețuri țintă pregătite: din ele se calculează adaosul propriu al fiecărui produs (Politică comercială →
// Adaos pe produs → „Adaos din prețul dorit”). Prețurile sunt fără TVA, pe bucată, cu capac inclus.
// 2.27.0: mai multe oferte pe aceeași familie (flacoane și canistre HDPE); rândurile cu `key` se potrivesc după produsul
// creat din catalog (Produse → Din cataloage), celelalte după volum și gramaj.
import { HDPE_CAP_PRICES, HDPE_CATALOG } from './catalogs';

export var PRICE_TARGETS = [
  {
    id: 'jars-2026',
    family: 'jars',
    label: 'Oferta Borcane PET 2026',
    segment: 'distributor',
    county: 'Ilfov',
    delivery: 'truck',
    rows: [
      { volumeMl: 1000, grams: 60, price: 2.07 },
      { volumeMl: 1500, grams: 60, price: 2.4 },
      { volumeMl: 2000, grams: 75, price: 2.43 },
      { volumeMl: 3000, grams: 83, price: 2.62 },
      { volumeMl: 5000, grams: 98, price: 3.17 },
      { volumeMl: 8000, grams: 145, price: 3.83 },
      { volumeMl: 10000, grams: 155, price: 4.38 },
      { volumeMl: 15000, grams: 220, price: 8.67 },
      { volumeMl: 20000, grams: 220, price: 9.77 },
    ],
  },
  {
    id: 'hdpe-flacoane-2026',
    family: 'hdpe',
    label: 'Oferta flacoane HDPE 2026 (DAP Iași)',
    segment: 'distributor',
    county: 'Iași',
    delivery: 'truck',
    rows: HDPE_CATALOG.filter((r) => r.kind === 'flacon').map((r) => ({
      key: r.key,
      name: r.name,
      volumeMl: r.volumeMl,
      grams: r.grams,
      price: r.dap,
    })),
  },
  {
    id: 'hdpe-canistre-2026',
    family: 'hdpe',
    label: 'Oferta canistre HDPE 2026 (DAP Iași)',
    segment: 'distributor',
    county: 'Iași',
    delivery: 'truck',
    rows: HDPE_CATALOG.filter((r) => r.kind === 'canistra').map((r) => ({
      key: r.key,
      name: r.name,
      volumeMl: r.volumeMl,
      grams: r.grams,
      price: r.dap,
    })),
  },
  {
    id: 'hdpe-capace-2026',
    family: 'closures',
    label: 'Capacele din oferta de flacoane HDPE 2026 (DAP Iași)',
    segment: 'distributor',
    county: 'Iași',
    delivery: 'truck',
    rows: HDPE_CAP_PRICES.map((r) => ({
      key: r.key,
      name: { 'c-hdpe-dmic': 'Capac D mic', 'c-hdpe-dmare': 'Capac D mare', 'c-hdpe-2piese': 'Capac 2 piese' }[r.key],
      price: r.dap,
    })),
  },
];

/** Ofertele pregătite pentru o familie. */
export var presetsFor = (family) => PRICE_TARGETS.filter((p) => p.family === family);

var fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Județul presetului în ediție (după identificator sau nume). */
export function targetCounty(state, preset) {
  return (
    state.counties.find((c) => c.id === preset.county || fold(c.name) === fold(preset.county))?.id || null
  );
}

/**
 * Produsele familiei care corespund rândurilor presetului (același volum și gramaj; filetul nu contează).
 * Întoarce { targets: {productId: preț}, missing: [rânduri fără produs] }.
 */
export function matchTargets(products, preset) {
  let targets = {},
    missing = [];
  for (let row of preset.rows) {
    let ok = (p) => p.family === preset.family && p.active && !p.colorOf,
      hits = row.key ? products.filter((p) => ok(p) && p.catalogKey === row.key) : [];
    if (!hits.length && row.volumeMl != null && !row.key)
      hits = products.filter(
        (p) =>
          ok(p) && Number(p.volumeMl) === row.volumeMl && Math.abs(Number(p.grams) - row.grams) < 0.01,
      );
    hits.length ? hits.forEach((p) => (targets[p.id] = row.price)) : missing.push(row);
  }
  return { targets, missing };
}

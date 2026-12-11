import {
  PACKAGING_MODES,
  TRAY_AREAS_MM2,
  catalogSourceRef,
  floorAtLeastOne,
  isPositiveNumber,
  makeOrigin,
  nearestByVolume,
  rigidCatalogRecords,
  round2,
} from './rigid-catalog-data';

export function deriveUnitsPerPack(e, t, n) {
  let r = rigidCatalogRecords.filter(
    (r) => r.family === e && r.volumeMl === t && r.mode === n && isPositiveNumber(r.units),
  );
  if (r.length) {
    let e = [...r].sort((e, t) => e.units - t.units)[0],
      t = [...new Set(r.map((e) => e.units))].sort((e, t) => e - t);
    return {
      value: e.units,
      origin: makeOrigin(
        'source',
        `${catalogSourceRef(e)} · ${e.units} buc/ambalaj.${t.length > 1 ? ' Formele din catalog au ' + t.join(', ') + ' buc; baza comună folosește minimul pentru a nu subestima costul.' : ''}`,
      ),
    };
  }
  if (n !== 'bag') {
    let r = n === 'tray' ? 'mini' : 'tray',
      i = rigidCatalogRecords
        .filter((n) => n.family === e && n.volumeMl === t && n.mode === r && isPositiveNumber(n.units))
        .sort((e, t) => e.units - t.units)[0];
    if (i) {
      let e = floorAtLeastOne((i.units * TRAY_AREAS_MM2[n]) / TRAY_AREAS_MM2[r]);
      return {
        value: e,
        origin: makeOrigin(
          'estimate',
          `${catalogSourceRef(i)} · ${i.units} × ${TRAY_AREAS_MM2[n]} / ${TRAY_AREAS_MM2[r]} = ${e} buc, rotunjit în jos. Proporție între suprafețele tăvițelor; așezarea reală poate diferi.`,
        ),
      };
    }
  }
  let i = rigidCatalogRecords.filter((t) => t.family === e && t.mode === n && isPositiveNumber(t.units)),
    a = !i.length;
  a &&
    (i = rigidCatalogRecords.filter((e) => e.family === 'pet' && e.mode === n && isPositiveNumber(e.units)));
  let o = nearestByVolume(i, t),
    s = floorAtLeastOne((o.units * o.volumeMl) / t);
  return {
    value: s,
    origin: makeOrigin(
      'estimate',
      `${catalogSourceRef(o)} · ${o.units} × ${o.volumeMl} / ${t} = ${s} buc, rotunjit în jos.${a ? ' Reper de flacon PET folosit orientativ pentru borcan; forma nu este verificată.' : ''}`,
    ),
  };
}
export function derivePalletUnits(e, t) {
  let n = rigidCatalogRecords.filter((e) => isPositiveNumber(e.units) && isPositiveNumber(e.packsPerPallet)),
    r = n
      .filter((n) => n.family === e.family && n.volumeMl === e.volumeMl && n.mode === t && n.units === e[t])
      .sort((e, t) => e.packsPerPallet - t.packsPerPallet)[0];
  if (r)
    return {
      value: r.units * r.packsPerPallet,
      origin: makeOrigin(
        'source',
        `${catalogSourceRef(r)} · ${r.units} buc × ${r.packsPerPallet} ambalaje = ${r.units * r.packsPerPallet} buc/palet.`,
      ),
    };
  let i = n.filter((n) => n.family === e.family && n.mode === t);
  (i.length || (i = n.filter((t) => t.family === e.family)), i.length || (i = n));
  let a = [...i].sort(
      (t, n) =>
        Math.abs(t.volumeMl - e.volumeMl) - Math.abs(n.volumeMl - e.volumeMl) ||
        t.units * t.packsPerPallet - n.units * n.packsPerPallet,
    )[0],
    o = e[t],
    s = floorAtLeastOne((a.units * a.packsPerPallet * a.volumeMl) / e.volumeMl / o),
    c = s * o;
  return {
    value: c,
    origin: makeOrigin(
      'estimate',
      `${catalogSourceRef(a)} · ${a.units} × ${a.packsPerPallet} × ${a.volumeMl} / ${e.volumeMl} buc/palet; ajustat la ${s} ambalaje întregi × ${o} = ${c}. Estimare după volum, fără validarea stivuirii.`,
    ),
  };
}
export function buildPackagingCatalogRow(e, t, n, r) {
  let i = {
    ...r,
    family: t,
    volumeMl: n,
    bag: null,
    tray: null,
    mini: null,
    origins: {},
    palletUnits: {},
    truckUnits: {
      ...r?.truckUnits,
    },
  };
  for (let e of PACKAGING_MODES) {
    let r = deriveUnitsPerPack(t, n, e);
    ((i[e] = r.value), (i.origins[e] = r.origin));
  }
  let a = rigidCatalogRecords.find(
    (e) => e.family === t && e.volumeMl === n && e.mode === 'bag' && isPositiveNumber(e.grams),
  );
  ((i.bagGrams = a?.grams ?? (t === 'jars' ? 100 : n <= 1500 ? 115 : n <= 2e3 ? 125 : 130)),
    (i.origins.bagGrams = a
      ? makeOrigin('source', `${catalogSourceRef(a)} · ${i.bagGrams} g/sac.`)
      : makeOrigin(
          'estimate',
          `Greutatea grupei apropiate: ${i.bagGrams} g/sac. PET până la 1,5 L: 115 g; 2 L: 125 g; peste 2 L: 130 g. Borcane: 100 g.`,
        )),
    (i.trayGrams = 700),
    (i.miniTrayGrams = 210),
    (i.origins.trayGrams = makeOrigin(
      'source',
      'CAT-Rigide.xlsx · PET, coloanele D–E: tăviță 800 × 1.200 mm, 700 g.',
    )),
    (i.origins.miniTrayGrams = makeOrigin(
      'source',
      'CAT-Rigide.xlsx · PET, coloanele D–E: tăviță 400 × 800 mm, 210 g.',
    )));
  let o = {
    ...e.config,
    ...e.expenseOverrides?.[t],
  };
  ((i.traySleeveGrams = 0),
    (i.shrinkGrams = o.shrinkGrams ?? round2((i.bagGrams * i.mini) / i.bag)),
    (i.origins.shrinkGrams =
      o.shrinkGrams == null
        ? makeOrigin(
            'estimate',
            `Folie termo pentru tăvița mini: ${i.bagGrams} g × ${i.mini} / ${i.bag} = ${i.shrinkGrams} g. Estimare după ambalajul din plastic; grosimea reală nu este cunoscută.`,
          )
        : makeOrigin('existing', 'Consumul pe tăviță mini deja configurat în platformă.')));
  for (let a of PACKAGING_MODES) {
    let o = derivePalletUnits(i, a);
    if (
      ((i.palletUnits[a] = o.value),
      (i.origins['palletUnits.' + a] = o.origin),
      isPositiveNumber(r?.truckUnits?.[a]))
    ) {
      i.origins['truckUnits.' + a] =
        r?.origins?.['truckUnits.' + a] ?? makeOrigin('existing', 'Capacitatea pe camion deja configurată.');
      continue;
    }
    let s = e.products.filter(
        (e) => e.family === t && isPositiveNumber(e.volumeMl) && isPositiveNumber(e.truckUnits),
      ),
      c = !s.length;
    c &&
      (s = e.products.filter(
        (e) => e.family === 'pet' && isPositiveNumber(e.volumeMl) && isPositiveNumber(e.truckUnits),
      ));
    let l = s.sort(
      (e, t) => Math.abs(e.volumeMl - n) - Math.abs(t.volumeMl - n) || e.truckUnits - t.truckUnits,
    )[0];
    l &&
      ((i.truckUnits[a] = floorAtLeastOne((l.truckUnits * l.volumeMl) / n)),
      (i.origins['truckUnits.' + a] = makeOrigin(
        l.volumeMl === n && !c ? 'existing' : 'estimate',
        `Capacitatea reperului ${l.name}: ${l.truckUnits} × ${l.volumeMl} / ${n} = ${i.truckUnits[a]} buc/camion. Capacitatea inițială este comună variantelor; poate fi corectată separat.${c ? ' Aproximare de la flacoane PET la borcane; nu reprezintă o încărcare verificată.' : ''}`,
      )));
  }
  return (
    (i.mini = floorAtLeastOne(i.tray / 3)),
    (i.origins.mini = makeOrigin('estimate', 'Raport standard / mini: 3:1.')),
    (i.palletUnits.mini = floorAtLeastOne(i.palletUnits.tray / i.tray) * 3 * i.mini),
    o.shrinkGrams ?? (i.shrinkGrams = round2((i.bagGrams * i.mini) / i.bag)),
    i
  );
}
export function migratePackagingReference(e) {
  if (e.packagingCatalog?.referenceVersion === 1) return e;
  let t = structuredClone(e);
  t.packagingCatalog ??= {
    version: 1,
    rows: [],
  };
  let n = new Set([
      ...rigidCatalogRecords.map((e) => `${e.family}:${e.volumeMl}`),
      ...t.products
        .filter((e) => ['pet', 'jars'].includes(e.family) && isPositiveNumber(e.volumeMl))
        .map((e) => `${e.family}:${e.volumeMl}`),
      ...t.packagingCatalog.rows
        .filter((e) => ['pet', 'jars'].includes(e.family))
        .map((e) => `${e.family}:${e.volumeMl}`),
    ]),
    r = t.packagingCatalog.rows;
  for (let e of n) {
    let [n, i] = e.split(':'),
      a = r.find((e) => e.family === n && e.volumeMl === Number(i)),
      o = buildPackagingCatalogRow(t, n, Number(i), a);
    a ? Object.assign(a, o) : r.push(o);
  }
  ((t.packagingCatalog.referenceVersion = 1),
    t.packagingCatalog.rows.sort((e, t) => e.family.localeCompare(t.family) || e.volumeMl - t.volumeMl));
  for (let e of t.products) ['pet', 'jars'].includes(e.family) && (e.reviewed = false);
  return t;
}
export function withDerivedPackagingPrices(e, t) {
  let n = e.packagingCatalog?.referenceVersion === 1;
  return {
    ...t,
    miniTrayPrice: t.miniTrayPrice ?? (n ? (t.trayPrice * 210) / 700 : null),
    shrinkPriceKg: t.shrinkPriceKg ?? (n ? t.bagPriceKg : null),
  };
}
export function migratePackagingCorrelation(e) {
  if (!e.packagingCatalog || e.packagingCatalog.correlationVersion === 1) return e;
  let t = structuredClone(e);
  for (let e of t.packagingCatalog.rows)
    !e.tray ||
      !['pet', 'jars'].includes(e.family) ||
      (e.origins?.mini?.kind !== 'manual' && (e.mini = Math.max(1, Math.floor(e.tray / 3))),
      e.mini &&
        e.palletUnits?.tray &&
        e.origins?.['palletUnits.mini']?.kind !== 'manual' &&
        e.origins?.palletUnits?.kind !== 'manual' &&
        (e.palletUnits.mini = Math.max(1, Math.floor(e.palletUnits.tray / e.tray)) * 3 * e.mini),
      e.origins?.shrinkGrams?.kind === 'estimate' &&
        e.bag &&
        e.bagGrams &&
        e.mini &&
        (e.shrinkGrams = Math.round(((e.bagGrams * e.mini) / e.bag) * 100) / 100));
  t.packagingCatalog.correlationVersion = 1;
  for (let e of t.products) ['pet', 'jars'].includes(e.family) && (e.reviewed = false);
  return t;
}
export function migrateTrayNoSleeve(e) {
  if (!e.packagingCatalog || e.packagingCatalog.standardTrayNoSleeve) return e;
  let t = structuredClone(e);
  t.packagingCatalog.standardTrayNoSleeve = true;
  for (let e of t.packagingCatalog.rows)
    ((e.traySleeveGrams = 0), e.origins && delete e.origins.traySleeveGrams);
  for (let e of t.products) ['pet', 'jars', 'hdpe'].includes(e.family) && (e.reviewed = false);
  return t;
}
export var packagingModeLabels = {
    bag: 'Sac / husă',
    tray: 'Tăviță standard',
    mini: 'Tăviță mini',
  },
  packagingModeSizes = {
    bag: '',
    tray: '800 × 1.200mm',
    mini: '400 × 800mm',
  },
  packagingModeLabel = (e, t) =>
    e.packagingCatalog?.referenceVersion === 1
      ? packagingModeLabels[t] + (packagingModeSizes[t] ? ' · ' + packagingModeSizes[t] : '')
      : {
          bag: 'Sac / husă',
          tray: 'Tăviță carton normală',
          mini: 'Tăviță carton mini',
        }[t],
  packagingModeOptions = Object.entries(packagingModeLabels).map(([e, t]) => ({
    value: e,
    label: t,
  })),
  catalogPackagedFamilies = ['pet', 'jars', 'hdpe'],
  isCatalogPackagedProduct = (e) => e.unit === 'buc' && catalogPackagedFamilies.includes(e.family),
  usesPackagingCatalog = (e, t) => !!e.packagingCatalog && isCatalogPackagedProduct(t),
  defaultPackagingMode = (e) => e.defaultPackaging ?? (e.packaging === 'tray' ? 'tray' : 'bag'),
  requirePackagingValue = (e, t, n = false) => {
    if (e == null || !Number.isFinite(e) || e < 0 || (n && e <= 0))
      throw Error('Completează ' + t + ' în Ambalare.');
    return e;
  };
export function findPackagingRowForProduct(e, t) {
  return e.packagingCatalog?.rows.find((e) => e.family === t.family && e.volumeMl === t.volumeMl);
}
export function resolvePackingSpec(e, t, n) {
  if (!usesPackagingCatalog(e, t)) return;
  let r = n ?? defaultPackagingMode(t);
  if (!(r in packagingModeLabels)) throw Error('Alege o modalitate de ambalare validă.');
  let i = findPackagingRowForProduct(e, t),
    a = i?.[r] ?? null;
  return {
    mode: r,
    label: packagingModeLabel(e, r),
    units: a,
    unitsPerPallet:
      i?.palletUnits?.[r] ??
      t.unitsPerPallet ??
      {
        ...e.config,
        ...e.expenseOverrides?.[t.family],
      }.unitsPallet,
    truckUnits: i?.truckUnits?.[r] ?? t.truckUnits,
  };
}

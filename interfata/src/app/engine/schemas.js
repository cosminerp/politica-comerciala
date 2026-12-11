import { ZodIssueCode } from 'zod';
import { z } from 'zod';

export function quantityMarkupRate(e, t, n) {
  let r = n.quantity ?? 1e3,
    i = (e.quantityPolicies || []).filter(
      (e) =>
        e.active &&
        e.family === t.family &&
        e.unit === t.unit &&
        (!e.countyId || e.countyId === n.county) &&
        r >= e.minQuantity &&
        (e.maxQuantity == null || r < e.maxQuantity) &&
        e.rates[n.segment] != null,
    ),
    a = i.filter((e) => e.countyId === n.county),
    o = a.length ? a : i;
  if (o.length > 1) throw Error('Adaosuri pe cantitate suprapuse. Verifică Politici comerciale → Cantități.');
  return o[0]?.rates[n.segment] ?? void 0;
}
export function validateQuantityPolicies(e) {
  let t = e.quantityPolicies || [],
    n = [];
  new Set(t.map((e) => e.id)).size !== t.length && n.push('Poziții duplicate în adaosurile pe cantitate.');
  for (let r of t)
    (r.maxQuantity != null &&
      r.maxQuantity <= r.minQuantity &&
      n.push('Limita superioară a cantității trebuie să fie mai mare decât limita inferioară.'),
      r.unit !== 'kg' &&
        (!Number.isInteger(r.minQuantity) || (r.maxQuantity != null && !Number.isInteger(r.maxQuantity))) &&
        n.push('Cantitățile în bucăți, role sau seturi trebuie să fie întregi.'),
      r.countyId &&
        !e.counties.some((e) => e.id === r.countyId) &&
        n.push('Județ inexistent în adaosurile pe cantitate.'));
  for (let e = 0; e < t.length; e++)
    for (let r = e + 1; r < t.length; r++) {
      let i = t[e],
        a = t[r];
      i.active &&
        a.active &&
        i.family === a.family &&
        i.unit === a.unit &&
        i.countyId === a.countyId &&
        Math.max(i.minQuantity, a.minQuantity) < Math.min(i.maxQuantity ?? 1 / 0, a.maxQuantity ?? 1 / 0) &&
        Object.keys(i.rates).some((e) => i.rates[e] != null && a.rates[e] != null) &&
        n.push('Adaosuri suprapuse pentru aceeași familie, categorie de client și județ.');
    }
  return n;
}
export var usesProductionRules = (e, t) =>
    e.manualProductionVersion !== 1 &&
    t.productionMode !== 'fixed' &&
    (t.productionMode === 'auto' || !!e.productionRouting?.includes(t.family)),
  inHalfOpenRange = (e, t, n) => e >= t && (n == null || e < n);
export function ruleMatchesProduct(e, t) {
  return (
    e.family === t.family &&
    e.unit === t.unit &&
    ((e.minVolumeMl === 0 && e.maxVolumeMl == null) ||
      (t.volumeMl != null && inHalfOpenRange(t.volumeMl, e.minVolumeMl, e.maxVolumeMl)))
  );
}
export function resolveProductionRule(e, t, n) {
  if (!Number.isFinite(n) || n <= 0 || n > 1e9 || (t.unit !== 'kg' && !Number.isInteger(n)))
    throw Error('Introdu o cantitate validă pentru acest produs.');
  if (!usesProductionRules(e, t)) return null;
  let r = (e.productionRules || [])
    .filter((e) => e.active && ruleMatchesProduct(e, t) && inHalfOpenRange(n, e.minQuantity, e.maxQuantity))
    .sort((e, t) => t.priority - e.priority);
  if (!r.length)
    throw Error(
      'Nu există o regulă de fabricație pentru volumul și cantitatea cerute. Verifică intervalele din Utilaje.',
    );
  if (r[1]?.priority === r[0].priority)
    throw Error('Reguli de fabricație suprapuse cu aceeași prioritate. Corectează intervalele din Utilaje.');
  let i = r[0],
    a = e.machines?.find((e) => e.id === i.machineId);
  if (!a?.active) throw Error('Utilajul regulii „' + i.name + '” este inactiv sau lipsește.');
  if (!a.families.includes(t.family))
    throw Error('Utilajul regulii nu este compatibil cu familia produsului.');
  if (a.outputUnit && a.outputUnit !== t.unit && i.hourlyOutput == null)
    throw Error('Completează productivitatea regulii în ' + t.unit + '/oră.');
  return {
    rule: i,
    machine: a,
  };
}
export var rangesOverlap = (e, t, n, r) => Math.max(e, n) < Math.min(t ?? 1 / 0, r ?? 1 / 0);
export function validateProductionRules(e) {
  if (e.manualProductionVersion === 1) return [];
  let t = [],
    n = e.productionRules || [],
    r = new Set();
  for (let i of n) {
    (r.has(i.id) && t.push('Regulă duplicată: ' + i.name),
      r.add(i.id),
      i.maxVolumeMl != null &&
        i.maxVolumeMl <= i.minVolumeMl &&
        t.push(i.name + ': limita superioară de volum trebuie să fie mai mare.'),
      i.maxQuantity != null &&
        i.maxQuantity <= i.minQuantity &&
        t.push(i.name + ': limita superioară de cantitate trebuie să fie mai mare.'),
      i.unit !== 'kg' &&
        (!Number.isInteger(i.minQuantity) || (i.maxQuantity != null && !Number.isInteger(i.maxQuantity))) &&
        t.push(i.name + ': pragurile pentru bucăți sau role trebuie să fie întregi.'));
    let n = e.machines?.find((e) => e.id === i.machineId);
    (!n || !n.families.includes(i.family)) && t.push(i.name + ': alege un utilaj compatibil cu familia.');
  }
  for (let e = 0; e < n.length; e++)
    for (let r = e + 1; r < n.length; r++) {
      let i = n[e],
        a = n[r];
      i.active &&
        a.active &&
        i.family === a.family &&
        i.unit === a.unit &&
        i.priority === a.priority &&
        rangesOverlap(i.minVolumeMl, i.maxVolumeMl, a.minVolumeMl, a.maxVolumeMl) &&
        rangesOverlap(i.minQuantity, i.maxQuantity, a.minQuantity, a.maxQuantity) &&
        t.push('Suprapunere la aceeași prioritate: „' + i.name + '” și „' + a.name + '”.');
    }
  return t;
}
export var amountSchema = z.number().finite().min(0).max(0xe8d4a51000),
  nullableAmountSchema = amountSchema.nullable(),
  idSchema = z.string().min(1).max(100),
  shortTextSchema = z.string().max(250),
  segmentSchema = z.enum(['representative', 'distributor', 'large', 'medium', 'small', 'retail']),
  familySchema = z.enum(['pet', 'jars', 'closures', 'dosing', 'hdpe', 'film']),
  pricingModelSchema = z.enum(['pet', 'purchase', 'injection', 'hdpe', 'film']),
  segmentRatesSchema = z.object({
    representative: nullableAmountSchema,
    distributor: nullableAmountSchema,
    large: nullableAmountSchema,
    medium: nullableAmountSchema,
    small: nullableAmountSchema,
    retail: nullableAmountSchema,
  }),
  configSchema = z.object({
    miniTrayPrice: nullableAmountSchema.optional(),
    miniTrayGrams: nullableAmountSchema.optional(),
    shrinkPriceKg: nullableAmountSchema.optional(),
    shrinkGrams: nullableAmountSchema.optional(),
    fx: amountSchema.positive(),
    vat: amountSchema.max(1),
    salary: amountSchema,
    meal: amountSchema,
    days: amountSchema.positive(),
    hours: amountSchema.positive(),
    electricity: amountSchema,
    scrapPer1000: amountSchema.max(1e3),
    productionOverhead: amountSchema.max(10),
    indirect: amountSchema.max(10),
    profit: amountSchema.max(10),
    bagPriceKg: amountSchema,
    bagGrams: amountSchema,
    trayPrice: amountSchema,
    trayGrams: amountSchema,
    packagingTax: amountSchema,
    stretchPriceKg: amountSchema,
    stretchGrams: amountSchema,
    palletPrice: amountSchema,
    palletKg: amountSchema,
    unitsPallet: amountSchema.positive(),
    truckKm: amountSchema,
    truckReturn: amountSchema.positive(),
    tirKm: amountSchema,
    tirCapacityFactor: amountSchema.positive(),
    pallexRate: amountSchema,
    rounding: z.number().int().min(2).max(6),
  }),
  octabinShape = {
    octabinSize: z.enum(['large', 'small']).optional(),
    octabinsPerShipment: z.number().int().positive().max(104).nullable().optional(),
  },
  freightShape = {
    freightMode: z.enum(['included', 'shipment', 'unknown']),
    unitsPerBox: nullableAmountSchema,
    boxesPerPallet: nullableAmountSchema,
    palletsPerShipment: nullableAmountSchema,
    stackLevels: z.number().int().min(1).max(4),
    freight: nullableAmountSchema,
    freightCurrency: z.enum(['EUR', 'RON']),
  },
  formulaShape = {
    formulaInputs: z
      .array(
        z.object({
          key: z.string().regex(/^extra_[a-z_]{1,40}$/),
          label: z.string().trim().min(1).max(100),
          value: nullableAmountSchema,
        }),
      )
      .max(20)
      .refine((e) => new Set(e.map((e) => e.key)).size === e.length, 'Variabile duplicate')
      .optional(),
    formulaDescription: z.string().max(6e3).optional(),
    materialName: shortTextSchema.optional(),
  },
  packagingModeSchema = z.enum(['bag', 'tray', 'mini']),
  packCountSchema = z.number().finite().int().positive().max(1e9).nullable(),
  packagingCountsSchema = z.object({
    bag: packCountSchema.optional(),
    tray: packCountSchema.optional(),
    mini: packCountSchema.optional(),
  }),
  packagingCatalogSchema = z
    .object({
      version: z.literal(1),
      referenceVersion: z.literal(1).optional(),
      correlationVersion: z.literal(1).optional(),
      standardTrayNoSleeve: z.literal(true).optional(),
      rows: z
        .array(
          z.object({
            family: familySchema,
            volumeMl: amountSchema.positive(),
            bag: packCountSchema,
            tray: packCountSchema,
            mini: packCountSchema,
            bagGrams: nullableAmountSchema.optional(),
            trayGrams: nullableAmountSchema.optional(),
            miniTrayGrams: nullableAmountSchema.optional(),
            traySleeveGrams: nullableAmountSchema.optional(),
            shrinkGrams: nullableAmountSchema.optional(),
            tirUnits: packagingCountsSchema.optional(),
            pallexPacks: packagingCountsSchema.optional(),
            pallexBagUnits: packCountSchema.optional(),
            origins: z
              .record(
                z.object({
                  kind: z.enum(['source', 'estimate', 'manual', 'existing']),
                  note: z.string().max(3e3),
                }),
              )
              .optional(),
            palletUnits: packagingCountsSchema.optional(),
            truckUnits: packagingCountsSchema.optional(),
          }),
        )
        .max(2e3),
    })
    .refine(
      (e) => new Set(e.rows.map((e) => e.family + ':' + e.volumeMl)).size === e.rows.length,
      'Volume duplicate în aceeași familie de ambalare.',
    ),
  unitSchema = z.enum(['buc', 'kg', 'rolă', 'set']),
  productSchema = z.object({
    petGroupId: idSchema.optional(),
    petUsual: z.boolean().optional(),
    retailCapIncluded: z.boolean().optional(),
    retailHandleIncluded: z.boolean().optional(),
    flexCategoryId: idSchema.nullable().optional(),
    unitSpecs: z
      .object({
        pieceGrams: amountSchema.positive().nullable(),
        piecesPerRoll: amountSchema.positive().int().nullable(),
        piecesPerSet: amountSchema.positive().int().nullable(),
        verified: z.boolean(),
      })
      .optional(),
    defaultPackaging: packagingModeSchema.optional(),
    ...formulaShape,
    productionMode: z.enum(['auto', 'fixed']).optional(),
    machineId: idSchema.nullable().optional(),
    packagingFlags: z
      .object({
        bag: z.boolean(),
        tray: z.boolean(),
        stretch: z.boolean(),
        pallet: z.boolean(),
      })
      .optional(),
    trayUnits: nullableAmountSchema.optional(),
    unitsPerPallet: nullableAmountSchema.optional(),
    id: idSchema,
    name: shortTextSchema.min(1),
    family: familySchema,
    unit: z.enum(['buc', 'kg', 'rolă', 'set']),
    neck: shortTextSchema,
    grams: nullableAmountSchema,
    volumeMl: nullableAmountSchema,
    preformId: idSchema.nullable(),
    capId: idSchema.nullable(),
    model: pricingModelSchema.nullable(),
    formula: z.string().max(500),
    machine: shortTextSchema,
    hourlyOutput: nullableAmountSchema,
    energyKw: nullableAmountSchema,
    operators: nullableAmountSchema,
    packUnits: nullableAmountSchema,
    truckUnits: nullableAmountSchema,
    packaging: z.enum(['bag', 'tray', 'manual']),
    packagingCost: nullableAmountSchema,
    acquisition: nullableAmountSchema,
    materialEurKg: nullableAmountSchema,
    retailCap: nullableAmountSchema,
    retailHandle: nullableAmountSchema,
    includePallet: z.boolean(),
    active: z.boolean(),
    reviewed: z.boolean(),
    note: z.string().max(2e3),
    markupOverridesQuantity: z.boolean().optional(),
    markup: segmentRatesSchema.partial(),
    materialId: z.string().min(1).max(100).nullable().optional(),
    closureKind: z.enum(['cap', 'handle', 'dosing']).optional(),
    standard: z.string().max(100).nullable().optional(),
    neckMm: nullableAmountSchema.optional(),
    runnerGrams: nullableAmountSchema.optional(),
    regrindPct: nullableAmountSchema.optional(),
    masterbatchPct: nullableAmountSchema.optional(),
    efficiency: nullableAmountSchema.optional(),
    machineHourlyCost: nullableAmountSchema.optional(),
    moldCostEur: nullableAmountSchema.optional(),
    moldLifePieces: nullableAmountSchema.optional(),
    setupHours: nullableAmountSchema.optional(),
    lotPieces: nullableAmountSchema.optional(),
    extraPer1000: nullableAmountSchema.optional(),
    cavities: nullableAmountSchema.optional(),
    cycleSeconds: nullableAmountSchema.optional(),
    boxUnits: nullableAmountSchema.optional(),
    acquisitionEur1000: nullableAmountSchema.optional(),
  }),
  categorySchema = z.object({
    ...formulaShape,
    model: pricingModelSchema,
    formula: z.string().min(1).max(500),
    materialEurKg: nullableAmountSchema,
    hourlyOutput: nullableAmountSchema,
    operators: amountSchema,
    energyKw: amountSchema,
    rates: segmentRatesSchema,
    rateSource: z.enum(['county', 'category']),
    rateMode: z.enum(['add', 'compound']),
    distributionFactor: amountSchema.positive(),
  }),
  productionRuleSchema = z.object({
    id: idSchema,
    name: shortTextSchema.trim().min(1),
    machineId: idSchema,
    family: familySchema,
    unit: z.enum(['buc', 'kg', 'rolă', 'set']),
    minVolumeMl: amountSchema,
    maxVolumeMl: nullableAmountSchema,
    minQuantity: amountSchema,
    maxQuantity: nullableAmountSchema,
    hourlyOutput: amountSchema.positive().nullable(),
    priority: amountSchema.int().max(1e4),
    active: z.boolean(),
  }),
  transportPolicySchema = z
    .object({
      version: z.literal(1),
      pallexPrice: amountSchema,
      pallexBands: z
        .array(
          z.object({
            maxVolumeMl: amountSchema.positive().nullable(),
            trays: amountSchema.positive().int().max(1e3),
          }),
        )
        .min(1)
        .max(30),
    })
    .superRefine((e, t) => {
      let n = 0;
      for (let r = 0; r < e.pallexBands.length; r++) {
        let i = e.pallexBands[r].maxVolumeMl;
        (r === e.pallexBands.length - 1
          ? i !== null &&
            t.addIssue({
              code: ZodIssueCode.custom,
              message: 'Ultimul interval Palex trebuie să acopere volumele mai mari.',
            })
          : (i == null || i <= n) &&
            t.addIssue({
              code: ZodIssueCode.custom,
              message: 'Intervalele Palex trebuie să aibă limite strict crescătoare.',
            }),
          i != null && (n = i));
      }
    }),
  quantityPolicySchema = z.object({
    id: idSchema,
    family: familySchema,
    unit: unitSchema,
    countyId: idSchema.nullable(),
    minQuantity: amountSchema.max(1e9),
    maxQuantity: amountSchema.positive().max(1e9).nullable(),
    rates: segmentRatesSchema.partial(),
    active: z.boolean(),
  });
z.object({
  manualProductionVersion: z.literal(1).optional(),
  quantityPolicies: z.array(quantityPolicySchema).max(2e3).optional(),
  petCatalogVersion: z.literal(1).optional(),
  preformCatalogVersion: z.literal(1).optional(),
  commercialCatalogVersion: z.literal(1).optional(),
  machineCategories: z
    .array(
      z.object({
        id: idSchema,
        name: shortTextSchema.trim().min(1),
      }),
    )
    .max(100)
    .optional(),
  retailAccessories: z
    .object({
      version: z.literal(1),
      caps: z
        .array(
          z.object({
            standard: shortTextSchema.min(1),
            price: nullableAmountSchema,
          }),
        )
        .max(200),
      handles: z
        .array(
          z.object({
            diameter: z.union([z.literal(28), z.literal(38), z.literal(48)]),
            price: nullableAmountSchema,
          }),
        )
        .max(3),
    })
    .optional(),
  preformLogisticsVersion: z.literal(1).optional(),
  transportPolicy: transportPolicySchema.optional(),
  flexCategories: z
    .array(
      z.object({
        id: idSchema,
        name: shortTextSchema.trim().min(1),
      }),
    )
    .max(100)
    .optional(),
  packagingCatalog: packagingCatalogSchema.optional(),
  productionRules: z.array(productionRuleSchema).max(1e3).optional(),
  productionRouting: z.array(familySchema).max(6).optional(),
  machineCatalogVersion: z.number().int().min(1).max(1).optional(),
  localities: z
    .array(
      z.object({
        id: idSchema,
        countyId: idSchema,
        name: shortTextSchema.trim().min(1),
        distance: amountSchema.max(1e4),
      }),
    )
    .max(2e3)
    .optional(),
  schemaVersion: z.number().int().min(1).max(2).optional(),
  preformOffers: z
    .array(
      z.object({
        id: idSchema,
        preformId: idSchema,
        supplierId: idSchema,
        priceMode: z.enum(['supplier', 'own']).optional(),
        price: nullableAmountSchema,
        basis: z.enum(['kg', 'thousand']),
        currency: z.enum(['EUR', 'RON']),
        active: z.boolean(),
        inheritShipping: z.boolean(),
        ...freightShape,
        ...octabinShape,
      }),
    )
    .max(12e3)
    .optional(),
  machines: z
    .array(
      z.object({
        categoryId: idSchema.nullable().optional(),
        id: idSchema,
        name: shortTextSchema.min(1),
        families: z.array(familySchema).max(6),
        code: shortTextSchema.optional(),
        section: shortTextSchema.optional(),
        process: shortTextSchema.optional(),
        model: shortTextSchema.optional(),
        manufacturer: shortTextSchema.optional(),
        serialNumber: shortTextSchema.optional(),
        year: nullableAmountSchema.optional(),
        installedKw: nullableAmountSchema.optional(),
        cavities: nullableAmountSchema.optional(),
        stations: nullableAmountSchema.optional(),
        capabilities: z.string().max(3e3).optional(),
        capacityNote: shortTextSchema.optional(),
        capacityUnit: shortTextSchema.optional(),
        location: shortTextSchema.optional(),
        sourceFile: shortTextSchema.optional(),
        sourceRow: amountSchema.int().optional(),
        warnings: z.array(shortTextSchema).max(10).optional(),
        outputUnit: z.enum(['buc', 'kg', 'rolă', 'set']).nullable().optional(),
        energyKw: nullableAmountSchema,
        operators: nullableAmountSchema,
        hourlyCost: nullableAmountSchema.optional(),
        hourlyOutput: nullableAmountSchema,
        active: z.boolean(),
        note: z.string().max(2e3),
      }),
    )
    .max(1e3)
    .optional(),
  expenseOverrides: z
    .record(
      configSchema
        .pick({
          salary: true,
          meal: true,
          days: true,
          hours: true,
          electricity: true,
          productionOverhead: true,
          indirect: true,
          bagPriceKg: true,
          bagGrams: true,
          miniTrayPrice: true,
          miniTrayGrams: true,
          shrinkPriceKg: true,
          shrinkGrams: true,
          trayPrice: true,
          trayGrams: true,
          packagingTax: true,
          stretchPriceKg: true,
          stretchGrams: true,
          palletPrice: true,
          palletKg: true,
          unitsPallet: true,
        })
        .partial(),
    )
    .optional(),
  config: configSchema,
  suppliers: z
    .array(
      z.object({
        standardRateBasis: z.record(shortTextSchema.min(1), z.enum(['kg', 'thousand'])).optional(),
        standardRates: z
          .record(shortTextSchema.min(1), nullableAmountSchema)
          .refine(
            (e) =>
              Object.keys(e).length <= 200 &&
              Object.keys(e).every((e) => e === e.replace(/\s+/g, '').toUpperCase()),
            'Standarde invalide.',
          )
          .optional(),
        id: idSchema,
        name: shortTextSchema.min(1),
        eurKg: nullableAmountSchema,
        country: shortTextSchema,
        active: z.boolean().optional(),
        freightMode: z.enum(['included', 'shipment', 'unknown']).optional(),
        freight: nullableAmountSchema.optional(),
        freightCurrency: z.enum(['EUR', 'RON']).optional(),
        palletsPerShipment: nullableAmountSchema.optional(),
        stackLevels: z.number().int().min(1).max(2).optional(),
      }),
    )
    .max(200),
  preforms: z
    .array(
      z.object({
        supplierSelection: z.enum(['auto_max', 'manual']).optional(),
        preferredSupplierId: idSchema.nullable().optional(),
        variant: shortTextSchema.optional(),
        toleranceGrams: amountSchema.optional(),
        id: idSchema,
        neck: shortTextSchema,
        grams: amountSchema.positive(),
        color: shortTextSchema,
        supplierId: idSchema.nullable(),
        eurKg: nullableAmountSchema,
        sourceRow: amountSchema.optional(),
        ...freightShape,
        ...octabinShape,
      }),
    )
    .max(4e3),
  caps: z
    .array(
      z.object({
        id: idSchema,
        name: shortTextSchema.min(1),
        grams: amountSchema.positive(),
        unitPrice: nullableAmountSchema,
        currency: z.enum(['EUR', 'RON']),
        ...freightShape,
        stackLevels: z.literal(1),
      }),
    )
    .max(1e3),
  products: z.array(productSchema).max(4e3),
  counties: z
    .array(
      z.object({
        id: idSchema,
        name: shortTextSchema,
        distance: amountSchema,
        rates: segmentRatesSchema,
      }),
    )
    .min(1)
    .max(100),
  categories: z.object({
    pet: categorySchema,
    jars: categorySchema,
    closures: categorySchema,
    dosing: categorySchema,
    hdpe: categorySchema,
    film: categorySchema,
  }),
  policyOverrides: z.record(segmentRatesSchema.partial()),
  source: z.string().max(3e3),
  closureSettings: z
    .object({
      version: z.literal(1),
      materials: z
        .array(
          z.object({
            id: z.string().min(1).max(100),
            name: z.string().min(1).max(250),
            eurKg: nullableAmountSchema,
          }),
        )
        .max(20),
      boxPrice: nullableAmountSchema,
      boxGrams: nullableAmountSchema,
      sackPrice: nullableAmountSchema,
      sackGrams: nullableAmountSchema,
      palletCost: amountSchema,
      boxesPerPallet: nullableAmountSchema,
      palletsTruck: nullableAmountSchema,
      palletsTir: nullableAmountSchema,
      masterbatchEurKg: nullableAmountSchema.optional(),
      formula: z.string().max(500),
    })
    .optional(),
}).superRefine((e, t) => {
  let n = new Map();
  for (let r of e.products)
    if (r.petGroupId) {
      ((r.family !== 'pet' && r.family !== 'jars') ||
        (r.preformId != null &&
          !e.preforms.some(
            (e) =>
              e.id === r.preformId &&
              e.grams === r.grams &&
              e.neck.replace(/\s+/g, '').toUpperCase() === r.neck.replace(/\s+/g, '').toUpperCase(),
          ))) &&
        t.addIssue({
          code: ZodIssueCode.custom,
          message: 'Preformă sau gramaj incompatibil la ' + r.name,
        });
      let i = n.get(r.petGroupId) || [];
      (i.push(r), n.set(r.petGroupId, i));
    }
  for (let e of n.values()) {
    let n = e[0];
    (e.some((e) => e.name !== n.name || e.volumeMl !== n.volumeMl || e.neck !== n.neck) ||
      new Set(e.map((e) => e.preformId)).size !== e.length) &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'Gramaje duplicate sau specificații necorelate în produsul ' + n.name,
      });
  }
  if (e.preformCatalogVersion === 1) {
    let n = e.preforms.map((e) => e.neck.replace(/\s+/g, '').toUpperCase() + ':' + e.grams);
    new Set(n).size !== n.length &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message:
          'Există deja o preformă cu același standard și gramaj. Folosește rândul existent pentru a adăuga furnizori.',
      });
  }
  if (e.machineCategories) {
    let n = e.machineCategories.map((e) => e.id),
      r = e.machineCategories.map((e) => e.name.trim().toLocaleLowerCase('ro'));
    (new Set(n).size !== n.length || new Set(r).size !== r.length) &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'Categorii de utilaje duplicate.',
      });
    for (let r of e.machines || [])
      r.categoryId &&
        !n.includes(r.categoryId) &&
        t.addIssue({
          code: ZodIssueCode.custom,
          message: 'Categorie inexistentă la ' + r.name,
        });
  }
  e.flexCategories &&
    new Set(e.flexCategories.map((e) => e.id)).size !== e.flexCategories.length &&
    t.addIssue({
      code: ZodIssueCode.custom,
      message: 'Categorii flexibile duplicate.',
    });
  for (let n of [...validateProductionRules(e), ...validateQuantityPolicies(e)])
    t.addIssue({
      code: ZodIssueCode.custom,
      message: n,
    });
  new Set((e.localities || []).map((e) => e.id)).size !== (e.localities || []).length &&
    t.addIssue({
      code: ZodIssueCode.custom,
      message: 'Localități duplicate.',
    });
  for (let n of e.localities || [])
    e.counties.some((e) => e.id === n.countyId) ||
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'Județ inexistent la ' + n.name,
      });
  for (let n of ['products', 'preforms', 'suppliers', 'counties', 'caps']) {
    let r = e[n].map((e) => e.id);
    new Set(r).size !== r.length &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: `Identificatori repetați: ${n}`,
      });
  }
  for (let n of e.products)
    e.retailAccessories &&
      ['pet', 'jars'].includes(n.family) &&
      n.unit !== 'buc' &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'PET-urile și borcanele PET se vând doar la bucată.',
      });
  for (let n of e.preforms)
    n.preferredSupplierId &&
      !e.suppliers.some((e) => e.id === n.preferredSupplierId) &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'Furnizor preferat inexistent.',
      });
  for (let n of e.preforms)
    n.supplierId &&
      !e.suppliers.some((e) => e.id === n.supplierId) &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'Furnizor inexistent.',
      });
  if (e.schemaVersion === 2) {
    (!e.preformOffers || !e.machines) &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'Lipsesc ofertele furnizorilor sau utilajele.',
      });
    let n = new Set();
    for (let r of e.preformOffers || []) {
      let i = r.preformId + ':' + r.supplierId;
      (n.has(i) &&
        t.addIssue({
          code: ZodIssueCode.custom,
          message: 'Ofertă furnizor repetată pentru aceeași preformă.',
        }),
        n.add(i),
        (!e.preforms.some((e) => e.id === r.preformId) || !e.suppliers.some((e) => e.id === r.supplierId)) &&
          t.addIssue({
            code: ZodIssueCode.custom,
            message: 'Ofertă de preformă cu legături inexistente.',
          }));
    }
    new Set((e.machines || []).map((e) => e.id)).size !== e.machines?.length &&
      t.addIssue({
        code: ZodIssueCode.custom,
        message: 'Utilaje duplicate.',
      });
    for (let n of e.products)
      n.machineId &&
        !e.machines?.some((e) => e.id === n.machineId && e.families.includes(n.family)) &&
        t.addIssue({
          code: ZodIssueCode.custom,
          message: 'Utilaj incompatibil la ' + n.name,
        });
  }
});
export var quoteConditionsSchema = z.object({
    packaging: packagingModeSchema.optional(),
    quantity: amountSchema.positive().max(1e9).optional(),
    locality: z.string().max(100).default(''),
    county: idSchema,
    segment: segmentSchema,
    delivery: z.enum(['exw', 'truck', 'tir', 'pallex']),
  }),
  customLineSourceSchema = z.object({
    name: z.string().max(1e3),
    price: nullableAmountSchema,
    currency: z.enum(['EUR', 'RON']).nullable(),
    unit: unitSchema.nullable(),
    vatMode: z.enum(['net', 'gross']).nullable(),
    vatRate: amountSchema.max(1).nullable(),
    unitsPerOfferUnit: amountSchema.positive().nullable(),
    offerUnit: unitSchema,
  });
(quoteConditionsSchema.extend({
  offerKind: z.enum(['custom', 'general', 'mixed']).default('custom'),
  historicalEdition: z.boolean().default(false),
  editionId: idSchema,
  title: shortTextSchema.min(1),
  customer: shortTextSchema,
  customerContact: shortTextSchema.default(''),
  deliveryCity: shortTextSchema.default(''),
  deliveryAddress: z.string().trim().max(500).default(''),
  paymentTerms: z.string().trim().max(500).default(''),
  deliveryTime: z.string().trim().max(500).default(''),
  orderConditions: z.string().trim().max(1e3).default(''),
  validUntil: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((e) => {
      let t = new Date(e);
      return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === e;
    }, 'Dată invalidă'),
  notes: z.string().max(3e3),
  parentId: idSchema.nullable().optional(),
  requestKey: z.string().uuid(),
  items: z
    .array(
      z.object({
        id: idSchema,
        source: customLineSourceSchema.optional(),
        unit: unitSchema.optional(),
        packaging: packagingModeSchema.optional(),
        quantity: amountSchema.positive().max(1e9),
      }),
    )
    .min(1)
    .max(500),
}),
  z.object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9._@-]{3,80}$/),
    password: z.string().min(12).max(256),
    name: shortTextSchema.min(2),
  }));

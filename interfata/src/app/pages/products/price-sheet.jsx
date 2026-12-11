import * as React from 'react';
import { ArrowUpRightIcon, TriangleAlertIcon } from '../../icons';
import { familyNames, formatNumber, segmentNames } from '../../lib/format';
import {
  computePrice,
  computePricePartial,
  effectiveSegment,
  preformCost,
  productionRates,
} from '../../engine/pricing';
import { quantityMarkupRate } from '../../engine/schemas';
import {
  CLOSURE_FAMILIES,
  closureExtraCosts,
  closureMaterial,
  closureProduction,
  closureSettingsFor,
  createClosureSettings,
} from '../../engine/closures';
import {
  FLEX_RATE_UNITS,
  flexFamily,
  flexMachineRate,
  flexPacking,
  flexPackingText,
  flexRoute,
  flexSettingsFor,
  flexPriceBase,
  flexStageLabelList,
  flexStepApplies,
  FLEX_FAMILY,
} from '../../engine/flex';
import { groupAverage, machinesForNegotiation, onMachine, unitRate } from '../../engine/machine-groups';
import { productRecipeId, recipeById } from '../../engine/recipes';
import { isManualSupplierSelection } from '../../engine/suppliers';
import { activePurchaseOffer, priceUnitText } from '../../engine/purchase';
import {
  defaultPackagingMode,
  packagingModeLabels,
  usesPackagingCatalog,
} from '../../engine/packaging-catalog';

// 2.19.0 · Fișa de calcul: lanțul complet al prețului unui produs — materie primă, rebuturi, transport, utilaj și
// productivitate, salarii, bonuri, energie, ambalare, indirecte, profit, prețul de fabrică, adaosul categoriei de
// client (cu sursa lui), transportul, rotunjirea și TVA-ul. Valorile vin din același calcul ca oferta (defalcarea
// motorului), deci se adună exact la preț; fiecare rând are legătura spre pagina unde se setează valoarea.

var n2 = (v, d = 2) =>
  v == null || !Number.isFinite(v) ? '—' : formatNumber(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d);
var nAuto = (v) =>
  v == null || !Number.isFinite(v) ? '—' : formatNumber(v, Math.abs(v) >= 100 || v % 1 === 0 ? 0 : 2);
var pct = (v, d = 2) => (v == null ? '—' : formatNumber(v * 100, d) + '%');

var DELIVERY = {
  exw: 'Ridicare din fabrică',
  truck: 'Camion',
  tir: 'TIR',
  pallex: 'Pallex',
};

// ── legăturile spre paginile de setare ─────────────────────────────────────────────────────────────────────────

var go = {
  product: (p, label = 'Fișa produsului') => ({ label, page: 'costs', target: { productId: p.id } }),
  cost: (tab, cost, family, label) => ({ label, page: 'expenses', target: { tab, cost, family } }),
  zone: (tab, zone, label) => ({ label, page: 'expenses', target: { tab, zone } }),
  machine: (id, label = 'Utilajul') => id && { label, page: 'machines', target: { machineId: id } },
  group: (id, label = 'Familia de utilaje') => id && { label, page: 'machines', target: { groupId: id } },
  machines: () => ({ label: 'Utilaje', page: 'machines', target: {} }),
  preform: (id) => ({ label: 'Preforma', page: 'preforms', target: { tab: 'preforms', preformId: id } }),
  suppliers: () => ({ label: 'Furnizori & tarife', page: 'preforms', target: { tab: 'suppliers' } }),
  caps: () => ({ label: 'Capace de borcane', page: 'preforms', target: { tab: 'caps' } }),
  retail: () => ({ label: 'Capace & mânere PF', page: 'preforms', target: { tab: 'retail' } }),
  recipe: (id) =>
    id && { label: 'Rețeta', page: 'expenses', target: { tab: 'materials', kind: 'recipe', recipeId: id } },
  material: (kind, id, label = 'Materia primă') => ({
    label,
    page: 'expenses',
    target: { tab: 'materials', kind, materialId: id },
  }),
  flexFamily: (id, label = 'Familia flexibilă') => ({ label, page: 'flexible', target: { familyId: id } }),
  policy: (tab, family, label) => ({ label, page: 'policies', target: { tab, family } }),
  purchase: (p) => ({ label: 'Costuri de achiziție', page: 'purchases', target: { productId: p.id } }),
  // 2.23.0: fără asistentul de formule: formula se vede și se modifică în fișa produsului.
  formula: (p) => ({ label: 'Formula (fișa produsului)', page: 'costs', target: { productId: p.id } }),
};

/** Valorile din Cheltuieli folosite de produs (cu valorile proprii secției, dacă există). */
function costConfig(state, p) {
  let own = state.expenseOverrides?.[p.family] || {};
  return {
    c: { ...state.config, ...own },
    own: (k) => own[k] != null,
  };
}

/** Ce nivel al politicii comerciale dă adaosul (aceeași ordine ca în calcul). */
export function markupSource(state, p, ctx) {
  let seg = effectiveSegment(state, p, ctx),
    c = { ...ctx, segment: seg },
    cat = state.categories[p.family],
    county = state.counties.find((x) => x.id === ctx.county),
    fam = flexSettingsFor(state, p) ? flexFamily(state.flexSettings, p.flex.familyId) : null,
    own = p.markup?.[seg],
    ov = state.policyOverrides?.[ctx.county + ':' + p.family]?.[seg],
    q;
  try {
    q = quantityMarkupRate(state, p, c);
  } catch {
    q = undefined;
  }
  let levels = [
      [
        c.clientRates?.[p.family],
        'client',
        'adaosul negociat cu clientul',
        { label: 'Clientul', page: 'clients', target: {} },
      ],
      [
        p.markupOverridesQuantity ? own : null,
        'product',
        'adaosul propriu al produsului (are prioritate față de cantități)',
        go.policy('products', p.family, 'Adaos pe produs'),
      ],
      [
        q,
        'quantity',
        'adaosul pe cantitate (' + formatNumber(c.quantity ?? 1e3, 0) + ' ' + p.unit + ')',
        go.policy('quantities', p.family, 'Politici · Cantități'),
      ],
      [own, 'product', 'adaosul propriu al produsului', go.policy('products', p.family, 'Adaos pe produs')],
      [
        fam?.rates?.[seg],
        'flexFamily',
        'adaosul familiei „' + fam?.name + '”',
        fam && go.flexFamily(fam.id, 'Familia ' + fam.name),
      ],
      [
        ov,
        'countyFamily',
        'adaosul județului ' + (county?.name || '') + ' pentru ' + familyNames[p.family],
        go.policy('counties', p.family, 'Politici · Județe'),
      ],
      cat.rateSource === 'county'
        ? [
            county?.rates?.[seg],
            'county',
            'adaosul de bază al județului ' + (county?.name || ''),
            go.policy('counties', p.family, 'Politici · Județe'),
          ]
        : [
            cat.rates?.[seg],
            'category',
            'adaosul categoriei de client pentru ' + familyNames[p.family],
            go.policy('category', p.family, 'Politici · Categorii'),
          ],
    ],
    hit = levels.find(([v]) => v != null) || levels[levels.length - 1];
  return { rate: hit[0] ?? null, kind: hit[1], label: hit[2], link: hit[3] };
}

/** Starea de calcul: închiderile au setările lor implicite până la prima completare (ca în Produse). */
export function sheetState(state, p) {
  return CLOSURE_FAMILIES.includes(p.family) && !state.closureSettings
    ? { ...state, closureSettings: createClosureSettings() }
    : state;
}

/** Legătura potrivită pentru o eroare de calcul (ce lipsește și unde se completează). */
export function errorLink(state, p, msg) {
  let m = String(msg || '').toLowerCase(),
    flex = flexSettingsFor(state, p);
  // Capacul borcanului (reper din Injecție): eroarea ține de reperul capacului.
  let cap = p.capProductId && state.products.find((x) => x.id === p.capProductId);
  if (cap && /reperul|reperului/.test(m)) return go.product(cap, 'Reperul capacului');
  if (/preform/.test(m)) return go.preform(p.preformId);
  if (/furnizor/.test(m)) return go.suppliers();
  if (/achiziți/.test(m)) return go.purchase(p);
  if (/rețet|materie prim|materii prime|€\/kg/.test(m))
    return flex ? go.flexFamily(p.flex.familyId) : go.zone('materials', null, 'Materii prime & rețete');
  // 2.23.0: ambalarea, cutia și paletul flexibilelor: direct la căsuța de completat (rândul familiei).
  if (flex) {
    let famId = p.flex.familyId,
      famName = (flex.families || []).find((f) => f.id === famId)?.name || '';
    if (/ambalarea \(lei|intră într-o cutie|ambalarea se dă|ambalare potrivită/.test(m))
      return {
        label: 'Ambalarea familiei ' + famName,
        page: 'expenses',
        target: { tab: 'packaging', flexPacking: famId },
      };
    if (/cutiei/.test(m))
      return {
        label: 'Cutia (ambalaje flexibile)',
        page: 'expenses',
        target: { tab: 'packaging', cost: /greutatea/.test(m) ? 'flex-boxGrams' : 'flex-boxPrice' },
      };
    if (/kilogramele pe palet/.test(m))
      return {
        label: 'Kg pe palet · ' + famName,
        page: 'expenses',
        target: { tab: 'loads', flexPallet: famId },
      };
    if (/pallex/.test(m)) return go.zone('freight', 'flexible', 'Transport · costuri');
  }
  if (/traseu|pasul|pasului/.test(m)) return go.flexFamily(p.flex?.familyId, 'Traseul familiei');
  // Valorile din Cheltuieli: fila și căsuța exactă (cu valoarea proprie a secției, dacă există).
  for (let [rx, tab, cost, label] of [
    [/salariul/, 'staff', 'salary', 'Cheltuieli · Personal'],
    [/bonurile/, 'staff', 'meal', 'Cheltuieli · Personal'],
    [/zilele/, 'staff', 'days', 'Cheltuieli · Personal'],
    [/orele/, 'staff', 'hours', 'Cheltuieli · Personal'],
    [/energiei/, 'energy', 'electricity', 'Cheltuieli · Energie'],
    [/taxa de ambalare|taxa ambalaj/, 'packaging', 'packagingTax', 'Cheltuieli · Ambalaje'],
    [/prețul paletului/, 'packaging', 'palletPrice', 'Cheltuieli · Ambalaje'],
    [/greutatea paletului/, 'packaging', 'palletKg', 'Cheltuieli · Ambalaje'],
    [/stretchul pe palet/, 'packaging', 'stretchGrams', 'Cheltuieli · Ambalaje'],
    [/prețul stretchului/, 'packaging', 'stretchPriceKg', 'Cheltuieli · Ambalaje'],
    [/indirecte de producție/, 'general', 'productionOverhead', 'Curs & costuri generale'],
    [/indirecte generale/, 'general', 'indirect', 'Curs & costuri generale'],
    [/profitul/, 'general', 'profit', 'Curs & costuri generale'],
  ])
    if (rx.test(m)) return go.cost(tab, cost, p.family, label);
  if (/salari|bonuri/.test(m)) return go.cost('staff', null, p.family, 'Cheltuieli · Personal');
  if (/utilaj|mașin|productivit|operator|consumul|cavit|ciclu|în cutie|matriț|lotul/.test(m))
    return go.product(p);
  if (/adaos|categorie comercial/.test(m)) return go.policy('category', p.family, 'Politici comerciale');
  if (flex && /ambal|palet|cutie/.test(m)) return go.flexFamily(p.flex.familyId, 'Familia flexibilă');
  if (/camion|palet|cursă|transport/.test(m)) return go.zone('loads', null, 'Transport · cantități');
  if (/ambal|cutie|sac|tăviț/.test(m)) return go.zone('packaging', null, 'Cheltuieli · Ambalaje');
  if (/curs|tva|indirecte|profit|rebutur|zecimale/.test(m))
    return go.zone('general', null, 'Curs & costuri generale');
  return go.product(p);
}

function rateUnitText(u) {
  return FLEX_RATE_UNITS.find((x) => x.value === u)?.label || u;
}

/** Utilajul și productivitatea (PET, borcane, flacoane suflate): de unde vine fiecare valoare. */
function machineInfo(state, p, ctx, r) {
  let m = (state.machines || []).find((x) => x.id === (r.production?.machineId || p.machineId)),
    g = null,
    rates;
  // 2.22.0: produsul pe o familie de utilaje: valorile sunt media familiei.
  if (!r.production && p.machineGroupId)
    try {
      g = groupAverage(state, p.machineGroupId, {
        accept: (x) => (x.families || []).includes(p.family),
        rate: unitRate(p.unit),
      });
    } catch {
      g = null;
    }
  try {
    rates = productionRates(state, p, ctx.quantity ?? 1e3);
  } catch {
    rates = null;
  }
  if (!rates) return null;
  let src = (own, ruleTxt) =>
    r.production ? ruleTxt : own ? 'proprie produsului' : g ? 'media familiei' : 'din fișa utilajului';
  return {
    machine: g ? null : m,
    group: g,
    detail:
      (g ? 'Familia ' + g.name + ' (media a ' + g.count + ' utilaje)' : m ? m.name : 'utilaj necompletat') +
      ' · ' +
      nAuto(rates.hourlyOutput) +
      ' ' +
      p.unit +
      '/oră (' +
      src(p.hourlyOutput != null, 'regula „' + r.production?.ruleName + '”') +
      ') · ' +
      n2(rates.operators) +
      ' operatori (' +
      src(p.operators != null, g ? 'media familiei' : 'din utilaj') +
      ') · ' +
      n2(rates.energyKw, 1) +
      ' kW (' +
      src(p.energyKw != null, g ? 'media familiei' : 'din utilaj') +
      ')',
    rates,
  };
}

/**
 * Fișa de calcul ca date: secțiuni cu rânduri { label, value (lei / UM) | null, detail, links }.
 * Valorile sunt cele din defalcarea calculului; rândurile fără valoare explică de unde vin datele.
 */
export function buildPriceSheet(state0, p0, ctx) {
  // 2.22.0: reperul cu prețul pe kg din produsul la kilogram: tot calculul (pe kg) este al produsului la kg.
  let from = null;
  if (p0.flex?.priceFromId)
    try {
      from = flexPriceBase(state0, p0);
    } catch {
      from = null;
    }
  let p = from || p0,
    state = sheetState(state0, p),
    ctxx = {
      ...ctx,
      packaging: usesPackagingCatalog(state, p) ? (ctx.packaging ?? defaultPackagingMode(p)) : ctx.packaging,
    },
    r = computePrice(state, p, ctxx, false),
    { c, own } = costConfig(state, p),
    cs = closureSettingsFor(state, p),
    fs = flexSettingsFor(state, p),
    fam = fs ? flexFamily(fs, p.flex.familyId) : null,
    model =
      (p.model || state.categories[p.family]?.model) === 'purchase'
        ? 'purchase'
        : fs
          ? 'flex'
          : cs
            ? 'closure'
            : p.model || state.categories[p.family]?.model,
    unit = p.unit,
    out = {
      state,
      ctx: ctxx,
      r,
      model,
      unit,
      sections: [],
      priceFrom: from ? { id: from.id, name: from.name } : null,
    };
  if (!r.ok) {
    ((out.error = r.error), (out.fix = errorLink(state, p, r.error)));
    // 2.23.0: fișa se arată și cu prețul incomplet (valoarea lipsă care se adună = 0), ca să se verifice restul.
    let rp = computePricePartial(state, p, ctxx, false);
    if (!rp.ok || !rp.partial?.length) return out;
    ((r = rp), (out.r = rp), (out.partial = rp.partial));
  }
  let A = { ...r.breakdown },
    used = new Set(),
    take = (k) => (used.add(k), A[k]),
    ownTxt = (k) => (own(k) ? ' (valoare proprie secției)' : ''),
    sections = out.sections,
    line = (label, value, detail, ...links) => ({ label, value, detail, links: links.filter(Boolean) }),
    v = r.variables || {};

  // ── 1. Materia primă ────────────────────────────────────────────────────────────────────────────────────────
  let mat = [];
  if (model === 'purchase') {
    let o = activePurchaseOffer(state, p),
      txt = o
        ? 'oferta de achiziție activă: ' +
          n2(o.activePrice, 4) +
          ' ' +
          priceUnitText(o) +
          (o.currency === 'EUR' ? ' × curs ' + n2(c.fx, 4) : '')
        : 'preț de achiziție introdus în produs';
    for (let k of ['Achiziție produs', 'Materie primă'])
      A[k] != null &&
        mat.push(
          line(k === 'Materie primă' ? 'Achiziție produs' : k, take(k), txt, go.purchase(p), go.product(p)),
        );
  } else {
    let detail = '',
      links = [];
    if (model === 'pet') {
      let pf = state.preforms.find((x) => x.id === p.preformId),
        sel = null;
      try {
        sel = preformCost(state, p.preformId);
      } catch {
        sel = null;
      }
      detail =
        'preforma ' +
        (pf ? pf.neck + ' · ' + n2(pf.grams, 2) + ' g' : '—') +
        ' · ' +
        (sel?.supplier || r.supplier || 'furnizor —') +
        ' · ' +
        n2(r.preformEur1000, 2) +
        ' €/1.000 buc × curs ' +
        n2(c.fx, 4) +
        ' · ' +
        (pf && isManualSupplierSelection(pf)
          ? 'furnizor ales manual'
          : 'alegere automată: furnizorul cu costul cel mai mare, cu transport');
      links = [go.preform(p.preformId), go.suppliers()];
    } else if (model === 'closure') {
      let rec = p.recipeId ? recipeById(state, p.recipeId) : null,
        cm = rec ? null : closureMaterial(cs, p),
        runner = p.runnerGrams ?? 0;
      detail =
        (rec ? 'rețeta „' + rec.name + '”' : cm ? cm.name : 'materie primă —') +
        ' · ' +
        n2(p.grams, 2) +
        ' g' +
        (runner > 0
          ? ' + culee ' +
            n2(runner, 2) +
            ' g ÷ ' +
            (p.cavities ?? '—') +
            ' cavități' +
            (p.regrindPct ? ' (reintrodusă ' + pct(p.regrindPct, 0) + ')' : '')
          : '') +
        ' × curs ' +
        n2(c.fx, 4);
      links = [
        rec
          ? go.recipe(rec.id)
          : cm
            ? go.material('closure', cm.id)
            : go.zone('materials', null, 'Materii prime'),
        go.product(p),
      ];
    } else if (model === 'flex') {
      let rec = p.flex.recipeId ? recipeById(state, p.flex.recipeId) : null;
      detail =
        (rec
          ? 'rețeta „' + rec.name + '”'
          : 'amestec propriu (' + (p.flex.materials || []).length + ' materii prime)') +
        ' · prețul amestecului × curs ' +
        n2(c.fx, 4) +
        ' · pentru 1 kg bun';
      links = [rec ? go.recipe(rec.id) : go.product(p), go.flexFamily(p.flex.familyId)];
    } else {
      let rid = productRecipeId(state, p),
        rec = rid ? recipeById(state, rid) : null;
      detail =
        (unit === 'kg' ? '1 kg' : n2(p.grams, 2) + ' g') +
        ' × ' +
        (rec
          ? 'rețeta „' + rec.name + '”' + (p.recipeId ? '' : ' (implicită familiei)')
          : 'preț ' + n2(p.materialEurKg ?? state.categories[p.family]?.materialEurKg, 3) + ' €/kg') +
        ' × curs ' +
        n2(c.fx, 4);
      links = [rec ? go.recipe(rec.id) : go.product(p), go.product(p)];
    }
    A['Materie primă'] != null && mat.push(line('Materie primă', take('Materie primă'), detail, ...links));
    if (A['Rebuturi material'] != null)
      mat.push(
        model === 'flex'
          ? line(
              'Rebuturi pe traseu',
              take('Rebuturi material'),
              'consum ' +
                n2(v.rebut, 4) +
                ' kg material pentru 1 kg bun (rebutul pașilor' +
                (r.flex?.grossGrams > r.flex?.netGrams ? ' + decupaj' : '') +
                ')',
              go.flexFamily(p.flex.familyId, 'Traseul familiei'),
            )
          : line(
              'Rebuturi material',
              take('Rebuturi material'),
              n2(c.scrapPer1000, 0) + ' buc în plus la 1.000 bune' + ownTxt('scrapPer1000'),
              go.cost('general', 'scrapPer1000', p.family, 'Curs & costuri generale'),
            ),
      );
    A['Transport materie primă'] != null &&
      (A['Transport materie primă'] !== 0 || model === 'pet') &&
      mat.push(
        line(
          'Transport preformă până la Focșani',
          take('Transport materie primă'),
          'tariful furnizorului ' +
            (r.supplier || '') +
            ', împărțit pe bucăți (octabine / cutii pe transport), cu rebuturi',
          go.suppliers(),
        ),
      );
  }
  mat.length && sections.push({ id: 'material', title: 'Materia primă', lines: mat });

  // ── 2. Producția: utilaj, productivitate, salarii, bonuri, energie ───────────────────────────────────────────
  let prod = [];
  if (model === 'flex') {
    let steps = flexRoute(fam, p).filter((s) => flexStepApplies(s, !!p.flex.printed)),
      labels = flexStageLabelList(r.flexStages || []),
      ownRoute = !!p.flex.route?.length;
    (r.flexStages || []).forEach((st, i) => {
      let s = steps[i] || {},
        g = null;
      if (s.machineGroupId)
        try {
          g = groupAverage(state, s.machineGroupId, {
            accept: (x) => (x.families || []).includes(FLEX_FAMILY),
            rate: (x) => flexMachineRate(x, s.rateUnit),
          });
        } catch {
          g = null;
        }
      let m = g ? null : (state.machines || []).find((x) => x.id === s.machineId),
        rate = s.rate ?? (g ? g.rate : flexMachineRate(m, s.rateUnit)),
        k = labels[i],
        parts = [
          ['salarii', st.salary],
          ['bonuri', st.meal],
          ['energie', st.energy],
          ['amortizare utilaj', st.machine],
          ['consumabile', st.extra],
          ['pregătire', st.setup],
        ]
          .filter(([, x]) => x)
          .map(([n, x]) => n + ' ' + n2(x, 4))
          .join(' + ');
      prod.push(
        line(
          'Pas · ' + st.label,
          A[k] != null ? take(k) : st.cost,
          (g ? 'Familia ' + g.name + ' (media a ' + g.count + ' utilaje)' : m ? m.name : 'fără utilaj') +
            ' · ' +
            nAuto(rate) +
            ' ' +
            rateUnitText(s.rateUnit) +
            (s.rate != null ? ' (pe pas)' : g ? ' (media familiei)' : ' (din fișa utilajului)') +
            ' = ' +
            nAuto(st.kgHour) +
            ' kg/oră · intră ' +
            n2(st.input, 4) +
            ' kg · ' +
            parts,
          ownRoute ? go.product(p, 'Traseul produsului') : go.flexFamily(p.flex.familyId, 'Traseul familiei'),
          g ? go.group(g.id) : go.machine(m?.id),
        ),
      );
    });
    prod.push(
      line(
        'Tarifele folosite',
        null,
        'salariu ' +
          n2(c.salary, 0) +
          ' lei/lună ÷ ' +
          n2(c.days, 0) +
          ' zile ÷ ' +
          n2(c.hours, 0) +
          ' ore · bon ' +
          n2(c.meal, 2) +
          ' lei/zi · energie ' +
          n2(c.electricity, 3) +
          ' lei/kWh',
        go.cost('staff', 'salary', p.family, 'Personal'),
        go.cost('energy', 'electricity', p.family, 'Energie'),
      ),
    );
  } else if (model !== 'purchase') {
    let info = null,
      cp = null;
    if (model === 'closure') {
      try {
        cp = closureProduction(state, p);
      } catch {
        cp = null;
      }
      cp &&
        prod.push(
          line(
            'Utilaj și productivitate',
            null,
            (cp.group
              ? 'Familia ' + cp.group.name + ' (media a ' + cp.group.count + ' mașini)'
              : cp.machine.name) +
              ' · ' +
              (p.cavities != null || p.cycleSeconds != null
                ? (p.cavities ?? '—') +
                  ' cavități × 3.600 ÷ ' +
                  n2(p.cycleSeconds, 1) +
                  ' s ciclu' +
                  (p.efficiency != null && p.efficiency !== 1 ? ' × eficiență ' + pct(p.efficiency, 0) : '')
                : 'productivitate fixă') +
              ' = ' +
              nAuto(cp.hourlyOutput) +
              ' buc/oră · ' +
              n2(cp.operators) +
              ' operatori · ' +
              n2(cp.energyKw, 1) +
              ' kW',
            go.product(p, 'Cavități și ciclu'),
            cp.group ? go.group(cp.group.id) : go.machine(cp.machine.id),
          ),
        );
    } else {
      info = machineInfo(state, p, ctxx, r);
      info &&
        prod.push(
          line(
            'Utilaj și productivitate',
            null,
            info.detail,
            go.product(p, 'Utilajul produsului'),
            info.group ? go.group(info.group.id) : go.machine(info.machine?.id, 'Fișa utilajului'),
          ),
        );
    }
    let rates = cp || info?.rates,
      perH = rates ? ' ÷ ' + nAuto(rates.hourlyOutput) + ' ' + unit + '/oră' : '',
      ops = rates ? ' × ' + n2(rates.operators) + ' op.' : '';
    A.Salarii != null &&
      prod.push(
        line(
          'Salarii',
          take('Salarii'),
          n2(c.salary, 0) +
            ' lei/lună ÷ ' +
            n2(c.days, 0) +
            ' zile ÷ ' +
            n2(c.hours, 0) +
            ' ore' +
            ops +
            perH +
            ownTxt('salary'),
          go.cost('staff', 'salary', p.family, 'Personal'),
        ),
      );
    A['Bonuri de masă'] != null &&
      prod.push(
        line(
          'Bonuri de masă',
          take('Bonuri de masă'),
          n2(c.meal, 2) + ' lei/zi ÷ ' + n2(c.hours, 0) + ' ore' + ops + perH + ownTxt('meal'),
          go.cost('staff', 'meal', p.family, 'Personal'),
        ),
      );
    A['Energie electrică'] != null &&
      prod.push(
        line(
          'Energie electrică',
          take('Energie electrică'),
          (rates ? n2(rates.energyKw, 1) + ' kW × ' : '') +
            n2(c.electricity, 3) +
            ' lei/kWh' +
            perH +
            ownTxt('electricity'),
          go.cost('energy', 'electricity', p.family, 'Energie'),
        ),
      );
    // 2.23.0: amortizarea + întreținerea utilajului la PET, borcane, PE / PP (doar dacă e completată).
    !cp &&
      A['Amortizare mașină'] != null &&
      prod.push(
        line(
          'Amortizare mașină',
          take('Amortizare mașină'),
          (rates?.hourlyCost != null ? n2(rates.hourlyCost, 2) + ' lei/oră' : 'amortizare + întreținere') +
            (info?.group ? ' (media familiei)' : '') +
            perH,
          info?.group
            ? go.group(info.group.id)
            : go.machine(info?.machine?.id || p.machineId, 'Fișa utilajului'),
        ),
      );
    if (cp) {
      let teamHour = ((c.salary / c.days + c.meal) / c.hours) * cp.operators,
        ex = closureExtraCosts(p, cp, c, c.fx, teamHour),
        rows = [
          [
            'Amortizare mașină',
            ex.machine,
            n2(cp.hourlyCost, 2) + ' lei/oră' + (cp.group ? ' (media familiei)' : '') + perH,
            cp.group ? go.group(cp.group.id) : go.machine(cp.machine.id),
          ],
          [
            'Amortizare matriță',
            ex.mold,
            n2(p.moldCostEur, 0) + ' € × curs ÷ ' + nAuto(p.moldLifePieces) + ' buc (durata matriței)',
            go.product(p),
          ],
          [
            'Schimbare matriță',
            ex.setup,
            n2(p.setupHours, 1) +
              ' ore × (echipă + energie + cost orar) ÷ lot ' +
              nAuto(p.lotPieces) +
              ' buc',
            go.product(p),
          ],
          ['Operații suplimentare', ex.extra, n2(p.extraPer1000, 2) + ' lei / 1.000 buc', go.product(p)],
        ];
      for (let [k, val, d, l] of rows)
        // Doar costurile completate (amortizare, matriță, schimbare, operații); cele goale nu adaugă nimic.
        (A[k] || val) && prod.push(line(k, A[k] != null ? take(k) : val, d, l));
    }
  }
  A['Indirecte de producție'] != null &&
    (model !== 'purchase' || A['Indirecte de producție']) &&
    prod.push(
      line(
        'Indirecte de producție',
        take('Indirecte de producție'),
        pct(c.productionOverhead) +
          ' × (producție ' +
          n2(r.processing, 4) +
          ' + ambalare ' +
          n2(r.packaging, 4) +
          ')' +
          ownTxt('productionOverhead'),
        go.cost('general', 'productionOverhead', p.family, 'Curs & costuri generale'),
      ),
    );
  prod.length &&
    sections.push({ id: 'production', title: 'Producția · utilaj și productivitate', lines: prod });

  // ── 3. Ambalarea (și capacul borcanului) ────────────────────────────────────────────────────────────────────
  let pack = [],
    packKeys = Object.keys(r.packagingDetails || { Ambalare: 0 }),
    packDetail = '',
    packLinks = [];
  if (model === 'closure') {
    packDetail =
      'cutie de ' +
      nAuto(p.boxUnits) +
      ' buc, sac, taxa pe ambalaj' +
      (cs?.palletCost > 0 ? ', palet (' + nAuto(cs.boxesPerPallet) + ' cutii)' : '');
    packLinks = [go.product(p, 'Bucăți în cutie'), go.zone('packaging', 'closures', 'Ambalaje · injecție')];
  } else if (model === 'flex') {
    packDetail =
      flexPackingText(flexPacking(fam, p), fam?.packagingLeiKg) +
      (p.flex.packing || p.flex.packagingLeiKg != null ? ' (excepție pe produs)' : ' (regula familiei)') +
      (flexPacking(fam, p) && flexPacking(fam, p).unit !== 'none' ? ' + palet și stretch' : '');
    // 2.24.0: regula familiei, cutia și paletul se modifică în Cheltuieli: legătura duce direct la rândul / căsuța lor.
    packLinks = [
      p.flex.packing || p.flex.packagingLeiKg != null
        ? go.product(p, 'Excepția produsului')
        : {
            label: 'Ambalarea familiei ' + (fam?.name || ''),
            page: 'expenses',
            target: { tab: 'packaging', flexPacking: p.flex.familyId },
          },
      go.zone('packaging', 'flexible', 'Cutia și paletul · Cheltuieli'),
      {
        label: 'Kg pe palet · ' + (fam?.name || ''),
        page: 'expenses',
        target: { tab: 'loads', flexPallet: p.flex.familyId },
      },
    ];
  } else if (model !== 'purchase') {
    let mode = r.packing?.mode;
    packDetail =
      (mode ? (packagingModeLabels[mode] || r.packing.label || mode) + ' · ' : '') +
      (r.packing?.units ? nAuto(r.packing.units) + ' buc / ambalaj · ' : '') +
      (r.packing?.unitsPerPallet ? nAuto(r.packing.unitsPerPallet) + ' buc / palet' : '');
    packLinks = [
      go.product(p, 'Ambalarea produsului'),
      go.zone('packaging', 'bottles', 'Cheltuieli · Ambalaje'),
    ];
  }
  // Detaliul și legăturile o singură dată (la prima componentă); celelalte rânduri doar cu valoarea.
  // Componentele cu valoare 0 (ex. fără cutie la flexibile, produs cumpărat) nu se afișează.
  for (let k of packKeys)
    A[k] != null &&
      !used.has(k) &&
      (A[k] !== 0 || (k === packKeys[packKeys.length - 1] && !pack.length && model !== 'purchase')) &&
      pack.push(pack.length ? line(k, take(k), '') : line(k, take(k), packDetail, ...packLinks));
  if (A['Capac borcan'] != null && !used.has('Capac borcan')) {
    let capP = p.capProductId ? state.products.find((x) => x.id === p.capProductId) : null,
      cap = !capP && p.capId ? (state.caps || []).find((x) => x.id === p.capId) : null;
    pack.push(
      line(
        'Capac borcan',
        take('Capac borcan'),
        capP
          ? 'reperul „' + capP.name + '” din Injecție (prețul lui de fabrică)'
          : cap
            ? 'capacul cumpărat „' + (cap.name || cap.id) + '”'
            : 'capac ales în produs',
        capP ? go.product(capP, 'Capacul') : go.caps(),
        go.product(p),
      ),
    );
  }
  pack.length && sections.push({ id: 'packaging', title: 'Ambalarea', lines: pack });

  // ── 4. Formula: indirecte generale, profit, alte valori ────────────────────────────────────────────────────
  let form = [
    line(
      'Formula de calcul',
      null,
      r.formula,
      (cs && model !== 'purchase') || fs ? go.product(p) : go.formula(p),
    ),
  ];
  for (let k of Object.keys(A))
    if (
      !used.has(k) &&
      (A[k] !== 0 || k === 'Formula de bază') &&
      ![
        'Indirecte generale',
        'Profit în formula de bază',
        'Adaos comercial',
        'Transport livrare',
        'Accesorii incluse',
        'Rotunjire',
      ].includes(k)
    )
      form.push(
        line(
          k,
          take(k),
          k === 'Formula de bază' ? r.breakdownNote : 'valoare din formula produsului',
          go.formula(p),
        ),
      );
  A['Indirecte generale'] != null &&
    form.push(
      line(
        'Indirecte generale',
        take('Indirecte generale'),
        pct(v.indirecte) + ' din formula de bază' + ownTxt('indirect'),
        go.cost('general', 'indirect', p.family, 'Curs & costuri generale'),
      ),
    );
  A['Profit în formula de bază'] != null &&
    form.push(
      line(
        'Profit în formula de bază',
        take('Profit în formula de bază'),
        pct(v.profit) + ownTxt('profit'),
        go.cost('general', 'profit', p.family, 'Curs & costuri generale'),
      ),
    );
  sections.push({ id: 'formula', title: 'Indirecte și profit', lines: form });
  out.factory = r.base;

  // ── 5. Prețul pentru client ───────────────────────────────────────────────────────────────────────────────
  let src = markupSource(state, p, ctxx),
    county = state.counties.find((x) => x.id === ctxx.county),
    loc = ctxx.locality ? state.localities?.find((x) => x.id === ctxx.locality) : null,
    km = loc?.distance ?? county?.distance,
    cat = state.categories[p.family],
    client = [];
  client.push(
    line(
      'Categoria clientului',
      null,
      segmentNames[ctxx.segment] +
        (r.segment && r.segment !== ctxx.segment
          ? ' → încadrat ca ' +
            segmentNames[r.segment] +
            ' după cantitate (' +
            formatNumber(ctxx.quantity ?? 1e3, 0) +
            ' ' +
            unit +
            ')'
          : ''),
      r.segment !== ctxx.segment ? go.policy('tiers', p.family, 'Încadrare clienți') : null,
    ),
  );
  client.push(
    line(
      'Adaos comercial',
      take('Adaos comercial'),
      pct(r.markup) +
        ' din prețul de fabrică · ' +
        src.label +
        (cat?.rateMode === 'compound'
          ? ' · compus: (1 + ' +
            pct((1 + r.markup) / cat.distributionFactor - 1) +
            ') × factorul de distribuție ' +
            n2(cat.distributionFactor, 3) +
            ' − 1'
          : ''),
      src.link,
    ),
  );
  client.push(
    line(
      'Transport livrare',
      take('Transport livrare'),
      r.freightInfo
        ? // Flexibilele se livrează pe paleți, la prețul Pallex pe palet (fără kilometri).
          'pe paleți · ' +
            n2(r.freightInfo.palletPrice, 2) +
            ' lei/palet ÷ ' +
            nAuto(r.freightInfo.kgPerPallet) +
            ' kg/palet' +
            (r.freightInfo.fullPallet
              ? ' (palet complet)'
              : ' · ' +
                r.freightInfo.pallets +
                ' paleți pentru ' +
                formatNumber(ctxx.quantity ?? 1e3, 0) +
                ' kg')
        : DELIVERY[ctxx.delivery] +
            (ctxx.delivery === 'exw'
              ? ' · fără transport'
              : ' · ' +
                (loc?.name || county?.name || '') +
                ' ' +
                nAuto(km) +
                ' km · ' +
                formatNumber(ctxx.quantity ?? 1e3, 0) +
                ' ' +
                unit),
      ctxx.delivery !== 'exw' &&
        (fs
          ? go.zone('freight', 'flexible', 'Transport · costuri')
          : go.zone('freight', null, 'Transport · costuri')),
      ctxx.delivery !== 'exw' &&
        go.zone('loads', fs ? 'flexible' : cs ? 'closures' : null, 'Transport · cantități'),
    ),
  );
  A['Accesorii incluse'] &&
    client.push(
      line(
        'Accesorii incluse',
        take('Accesorii incluse'),
        'capacul / mânerul inclus la persoane fizice',
        go.retail(),
      ),
    );
  client.push(
    line(
      'Rotunjire',
      take('Rotunjire'),
      c.rounding + ' zecimale la prețul fără TVA',
      go.cost('general', 'rounding', p.family, 'Curs & costuri generale'),
    ),
  );
  sections.push({ id: 'client', title: 'Prețul pentru client', lines: client });
  out.net = r.net;
  out.gross = r.gross;
  out.vat = c.vat;
  return out;
}

/** Prețul pe toate categoriile de clienți, în aceleași condiții (județ, livrare, cantitate). */
export function segmentPrices(state0, p, ctx) {
  let state = sheetState(state0, p);
  return Object.keys(segmentNames).map((seg) => {
    let c = { ...ctx, segment: seg },
      r = computePrice(state, p, c, false);
    return { seg, r, eff: r.ok ? r.segment : seg };
  });
}

/**
 * 2.22.0 · Prețul pe fiecare utilaj din familia (familiile) de utilaje a produsului, în aceleași condiții: oferta
 * folosește media familiei, negocierea „la sânge” se face pe utilajul anume.
 */
export function machinePrices(state0, p, ctx) {
  let state = sheetState(state0, p);
  return machinesForNegotiation(state, p)
    .filter(Boolean)
    .map((m) => {
      let q = onMachine(state, p, m.id);
      return q ? { m, r: computePrice(state, q, ctx, false) } : null;
    })
    .filter(Boolean);
}

function SheetLink({ link, onGo }) {
  if (!link) return null;
  return (
    <button type="button" className="psheet-link" onClick={() => onGo(link)} data-link-page={link.page}>
      {link.label}
      <ArrowUpRightIcon size={12} />
    </button>
  );
}

/** Fișa de calcul a produsului, cu legăturile spre pagina fiecărei valori. */
export function PriceSheet({ state, p, ctx, onGo, onSegment }) {
  let sheet = React.useMemo(() => buildPriceSheet(state, p, ctx), [state, p, ctx]),
    grid = React.useMemo(() => segmentPrices(state, p, ctx), [state, p, ctx]),
    perMachine = React.useMemo(() => machinePrices(state, p, sheet.ctx || ctx), [state, p, sheet.ctx, ctx]),
    digits = state.config.rounding ?? 4,
    u = p.unit;
  if (sheet.error && !sheet.partial)
    return (
      <section className="panel panel-pad psheet" data-price-sheet={p.id}>
        <div className="psheet-error">
          <TriangleAlertIcon size={16} />
          <div>
            <b>Prețul nu se poate calcula încă</b>
            <p>{sheet.error}</p>
          </div>
          <SheetLink link={sheet.fix} onGo={onGo} />
        </div>
      </section>
    );
  return (
    <section className="panel psheet" data-price-sheet={p.id}>
      {sheet.partial && (
        <div className="psheet-error" data-sheet-partial>
          <TriangleAlertIcon size={16} />
          <div>
            <b>Preț incomplet: {sheet.error}</b>
            <p>
              Componentele de mai jos sunt calculate fără {sheet.partial.join(', ')}. După completare, prețul
              apare întreg.
            </p>
          </div>
          <SheetLink link={sheet.fix} onGo={onGo} />
        </div>
      )}
      {sheet.priceFrom && (
        <p className="psheet-from" data-sheet-price-from={sheet.priceFrom.id}>
          <span>
            Reperul își ia prețul pe kg din produsul la kilogram <b>„{sheet.priceFrom.name}”</b>: fișa de mai
            jos este a acestuia; prețul pe bucată / rolă = preț pe kg × kg pe bucată / rolă.
          </span>
          <SheetLink link={go.product(sheet.priceFrom, 'Produsul la kg')} onGo={onGo} />
        </p>
      )}
      <ol className="psheet-sections">
        {sheet.sections.map((s) => {
          let sub = s.lines.reduce((a, l) => a + (l.value || 0), 0);
          return (
            <li key={s.id} className="psheet-section" data-sheet-section={s.id}>
              <h3>
                <span>{s.title}</span>
                <b className="num">{n2(sub, digits)}</b>
              </h3>
              <ul className="psheet-lines">
                {s.lines.map((l, i) => (
                  <li
                    key={i}
                    className={'psheet-line' + (l.value == null ? ' info' : '')}
                    data-sheet-line={l.label}
                  >
                    <span className="psheet-label">{l.label}</span>
                    <span className="psheet-val num">{l.value == null ? '' : n2(l.value, 4)}</span>
                    {(l.detail || l.links.length > 0) && (
                      <span className="psheet-sub">
                        {l.detail && <small className="psheet-detail">{l.detail}</small>}
                        {l.links.map((k, j) => (
                          <SheetLink key={j} link={k} onGo={onGo} />
                        ))}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {s.id === 'formula' && (
                <p className="psheet-milestone" data-factory-price>
                  <span>Preț de fabrică</span>
                  <b className="num">
                    {n2(sheet.factory, 4)} lei / {u}
                  </b>
                  <small>fără adaos comercial, livrare și TVA</small>
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="psheet-total" data-net-price>
        <span>
          Preț fără TVA
          <small>
            {segmentNames[sheet.ctx.segment]} · {DELIVERY[sheet.ctx.delivery]}
          </small>
        </span>
        <b className="num">
          {n2(sheet.net, digits)} lei / {u}
        </b>
        <span className="psheet-vat">
          cu TVA {pct(sheet.vat, 0)}: <b className="num">{n2(sheet.gross, 2)} lei</b>
        </span>
      </div>
      <div className="psheet-grid" data-segment-grid>
        <h3>Pe categorii de clienți · aceleași condiții</h3>
        <table>
          <thead>
            <tr>
              <th>Categoria</th>
              <th className="num">Adaos</th>
              <th className="num">Fără TVA</th>
              <th className="num">Cu TVA</th>
            </tr>
          </thead>
          <tbody>
            {grid.map(({ seg, r, eff }) => (
              <tr key={seg} data-selected={seg === sheet.ctx.segment || undefined}>
                <td>
                  <button type="button" className="psheet-seg" onClick={() => onSegment?.(seg)}>
                    {segmentNames[seg]}
                  </button>
                  {eff !== seg && <small className="muted"> → {segmentNames[eff]}</small>}
                </td>
                <td className="num">{r.ok ? pct(r.markup, 1) : '—'}</td>
                <td className="num">
                  {r.ok ? n2(r.net, digits) : <small className="muted">{r.error}</small>}
                </td>
                <td className="num">{r.ok ? n2(r.gross, 2) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {perMachine.length > 0 && (
        <div className="psheet-grid" data-machine-prices={perMachine.length}>
          <h3>Pe utilaj anume · pentru negociere</h3>
          <table>
            <thead>
              <tr>
                <th>Utilajul</th>
                <th className="num">Fără TVA</th>
                <th className="num">Față de medie</th>
              </tr>
            </thead>
            <tbody>
              {perMachine.map(({ m, r }) => (
                <tr key={m.id}>
                  <td>
                    <button
                      type="button"
                      className="psheet-seg"
                      onClick={() => onGo(go.machine(m.id, m.name))}
                    >
                      {m.code || m.name}
                    </button>
                  </td>
                  <td className="num">
                    {r.ok ? n2(r.net, digits) : <small className="muted">{r.error}</small>}
                  </td>
                  <td className="num">
                    {r.ok && sheet.net
                      ? (r.net >= sheet.net ? '+' : '−') + pct(Math.abs(r.net / sheet.net - 1), 1)
                      : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted psheet-note">
            Prețul de listă folosește media familiei de utilaje. La ofertare, în „Preț negociat”, poți alege
            prețul pe un utilaj anume.
          </p>
        </div>
      )}
    </section>
  );
}

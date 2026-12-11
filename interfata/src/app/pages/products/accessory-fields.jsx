import { Field, SelectField } from '../../components/ui/form-controls';
import { formatLei, formatNumber, formatVolumeText, sectionNames } from '../../lib/format';
import {
  CLOSURE_FAMILIES,
  closureKind,
  closureMm,
  closureStandardKey,
  standardKey,
} from '../../engine/closures';
import { accessoryCost, fittingClosures, retailAccessoryLinks } from '../../engine/pricing';
import { getProductNeck, neckHandleDiameter } from '../../engine/suppliers';
import { focusTo } from '../../lib/focus';
import { CalcValue } from '../../components/CalcValue';
import { LINK, nf } from '../../lib/calc-explain';

/** 2.24.0 · Costul unui accesoriu pus pe flacon: reperul din Injecție (fără indirecte generale și profit) sau manual. */
function explainAccessory(state, id, legacy, what) {
  let part = id && (state.products || []).find((x) => x.id === id),
    cost = null,
    error = '';
  if (part)
    try {
      cost = accessoryCost(state, id);
    } catch (e) {
      error = e.message;
    }
  return part
    ? {
        title: what + ' · ' + formatVolumeText(part.name),
        subtitle:
          'Reper din ' + sectionNames.injection + ' · costul direct, fără indirecte generale și profit',
        value: cost == null ? null : nf(cost, 4) + ' lei / buc',
        formula: 'Cost = formula reperului din Injecție, cu indirectele generale și profitul 0',
        rows: [
          {
            label: 'Reperul din ' + sectionNames.injection,
            value: cost == null ? 'de completat' : nf(cost, 4) + ' lei',
            detail: 'materie primă / achiziție, producție, ambalare (clic pe valorile din fișa reperului)',
            links: [LINK.product(part.id, 'Fișa reperului')],
          },
        ],
        missing: error ? [{ label: error, link: LINK.product(part.id, 'Fișa reperului') }] : [],
      }
    : {
        title: what + ' · cost manual',
        subtitle: 'Fără reper legat din ' + sectionNames.injection,
        value: legacy == null ? null : nf(legacy, 4) + ' lei / buc',
        rows: [
          {
            label: 'Cost manual',
            value: legacy == null ? 'de completat' : nf(legacy, 4) + ' lei',
            detail: 'din lista „Capace & mânere PF” (sau leagă un reper din ' + sectionNames.injection + ')',
            links: [{ label: 'Capace & mânere PF', page: 'preforms', target: { tab: 'retail' } }],
          },
        ],
      };
}

// 2.16.0 · Accesoriile din Injecție (capace, mânere, pompițe, triggere) puse pe flacoane și borcane.
// Reperele se gestionează în Produse → Injecție (fabricate sau cumpărate); aici doar se aleg.

/** Reperele din Injecție de un anumit tip (cap / dosing / handle), active. */
export function injectionParts(state, kinds) {
  return (state.products || []).filter(
    (p) => p.active && CLOSURE_FAMILIES.includes(p.family) && kinds.includes(closureKind(p)),
  );
}

/** Eticheta reperului cu costul lui (sau ce lipsește). */
export function partLabel(state, p) {
  try {
    return formatVolumeText(p.name) + ' · cost ' + formatNumber(accessoryCost(state, p.id), 4) + ' lei';
  } catch (e) {
    return formatVolumeText(p.name) + ' · ' + e.message.replace(/\.$/, '');
  }
}

/** Capacul borcanului: un reper din Injecție (potrivit pe filet) sau, ca până acum, un capac din lista veche. */
export function JarCapField({ state, p, disabled, edit, go }) {
  let key = standardKey(p.neck),
    parts = injectionParts(state, ['cap']).filter(
      (x) => x.id === p.capProductId || !key || closureStandardKey(x) === key,
    ),
    value = p.capProductId ? 'p:' + p.capProductId : p.capId ? 'c:' + p.capId : 'none',
    set = (v) =>
      edit((s) => {
        let x = s.products.find((y) => y.id === p.id);
        x &&
          (v.startsWith('p:')
            ? ((x.capProductId = v.slice(2)), (x.capId = null))
            : ((x.capId = v.startsWith('c:') ? v.slice(2) : null), (x.capProductId = null)));
      });
  return (
    <Field
      label="Capacul borcanului"
      hint={
        parts.length
          ? 'Costul capacului (din ' + sectionNames.injection + ') intră în prețul borcanului.'
          : 'Niciun capac potrivit în ' +
            sectionNames.injection +
            ' pentru filetul ' +
            (p.neck || '—') +
            '. Adaugă-l în Produse → ' +
            sectionNames.injection +
            '.'
      }
    >
      <SelectField
        disabled={disabled}
        value={value}
        onChange={set}
        options={[
          { value: 'none', label: 'Alege capacul' },
          ...parts.map((x) => ({ value: 'p:' + x.id, label: partLabel(state, x) })),
          ...(state.caps || []).map((c) => ({ value: 'c:' + c.id, label: c.name + ' (lista veche)' })),
        ]}
      />
      {p.capProductId && go && (
        <button
          type="button"
          className="text-link"
          onClick={() => focusTo(go, 'costs', { productId: p.capProductId })}
        >
          Deschide capacul în {sectionNames.injection}
        </button>
      )}
    </Field>
  );
}

/** Reperele care se potrivesc pe un standard de flacon: capace/pompițe după filet, mânere după diametru. */
export function partsForStandard(state, standard, kind) {
  let key = standardKey(standard);
  return kind === 'handle'
    ? injectionParts(state, ['handle']).filter((x) => closureMm(x) === standard)
    : injectionParts(state, ['cap', 'dosing']).filter((x) => closureStandardKey(x) === key);
}

/** Ce primește implicit flaconul la persoane fizice: capacul și mânerul, cu costul (din Injecție sau manual). */
export function RetailDefaultsSummary({ state, p }) {
  let neck = getProductNeck(state, p),
    dia = neckHandleDiameter(neck),
    links = retailAccessoryLinks(state, p, null),
    byId = (id) => (state.products || []).find((x) => x.id === id),
    text = (id, legacy) => {
      if (!id) return legacy == null ? 'de completat' : formatLei(legacy) + ' / buc (cost manual)';
      try {
        return (
          formatVolumeText(byId(id)?.name || '') + ' · ' + formatLei(accessoryCost(state, id)) + ' / buc'
        );
      } catch (e) {
        return formatVolumeText(byId(id)?.name || '') + ' · ' + e.message;
      }
    },
    alt = fittingClosures(state, p).length;
  return (
    <div className="inherited-summary" data-retail-defaults>
      <span>
        {'Capac ' + formatVolumeText(neck) + ': '}
        <CalcValue
          id="retail-cap"
          explain={() => explainAccessory(state, links.capId, links.legacyCap, 'Capac PF')}
        >
          <b>{text(links.capId, links.legacyCap)}</b>
        </CalcValue>
      </span>
      <span>
        {'Mâner ' + (dia ? dia + 'mm' : '') + ': '}
        {dia ? (
          <CalcValue
            id="retail-handle"
            explain={() => explainAccessory(state, links.handleId, links.legacyHandle, 'Mâner PF')}
          >
            <b>{text(links.handleId, links.legacyHandle)}</b>
          </CalcValue>
        ) : (
          <b>Nu se aplică</b>
        )}
      </span>
      {alt > 1 && (
        <span>{alt + ' închideri potrivite în ' + sectionNames.injection + ' (se pot alege în ofertă)'}</span>
      )}
    </div>
  );
}

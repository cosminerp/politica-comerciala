import * as React from 'react';
import { ArrowRightIcon } from '../icons';
import { apiRequest, formatNumber } from '../lib/format';
import { focusTo } from '../lib/focus';

// „Unde se folosește”: lista din Cheltuieli (materie primă → rețete, familii, produse, repere ale clienților)
// și legăturile inverse din produse și rețete (→ materia primă în Cheltuieli).

var pctText = (v) => (v == null ? '' : formatNumber(v * 100, (v * 100) % 1 ? 1 : 0) + '%');

/** Butonul din rând: câte locuri folosesc materia primă; deschide lista. */
export function UsageToggle({ count, open, onClick, label, zero = 'Nefolosit', clickable = false }) {
  let active = count > 0 || clickable;
  return (
    <button
      type="button"
      className={'usage-toggle' + (count ? '' : ' none') + (active ? ' active' : '')}
      aria-expanded={open}
      aria-label={label}
      disabled={!active}
      onClick={onClick}
    >
      {count ? 'Folosit în ' + count : zero}
      {active && <ArrowRightIcon size={12} className={open ? 'open' : undefined} />}
    </button>
  );
}

/** Lista grupată; fiecare element duce la pagina lui. */
export function UsagePanel({ groups, empty = 'Nu este folosit nicăieri.' }) {
  let shown = groups.filter((g) => g.items.length);
  if (!shown.length) return <p className="usage-empty muted">{empty}</p>;
  return (
    <div className="usage-panel">
      {shown.map((g) => (
        <div key={g.title} className="usage-group">
          <h5>
            {g.title} <small>{g.items.length}</small>
          </h5>
          <div className="usage-items">
            {g.items.map((x) => (
              <button
                key={x.key}
                type="button"
                className={'usage-item' + (x.inactive ? ' inactive' : '')}
                title={x.title || 'Deschide'}
                onClick={x.onClick}
              >
                <b>{x.label}</b>
                {x.sub && <small>{x.sub}</small>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Reperele configurate ale clienților, pe materie primă (o singură cerere pentru toată pagina). */
export function useClientMaterialUsage(enabled = true) {
  let [usage, setUsage] = React.useState({});
  React.useEffect(() => {
    if (!enabled) return;
    let stop = false;
    apiRequest('clients/material-usage')
      .then((r) => stop || setUsage(r.usage || {}))
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [enabled]);
  return usage;
}

/** Grupurile pentru o materie primă flexibilă. */
export function flexUsageGroups(usage, clientRows, go, indexedIds = new Set()) {
  let item = (p) => ({
    key: p.id,
    label: p.name,
    sub: [p.group, pctText(p.pct), p.recipe && 'rețeta ' + p.recipe, !p.active && 'inactiv']
      .filter(Boolean)
      .join(' · '),
    inactive: !p.active,
    onClick: () => focusTo(go, 'costs', { productId: p.id }),
  });
  return [
    {
      title: 'Produse fabricate',
      items: usage.products.filter((p) => !p.purchased).map(item),
    },
    {
      // Cele indexate după acest material apar în grupul lor (o singură dată).
      title: 'Produse cumpărate (materialul dă doar gramajul)',
      items: usage.products.filter((p) => p.purchased && !indexedIds.has(p.id)).map(item),
    },
    {
      title: 'Rețete',
      items: usage.recipes.map((r) => ({
        key: r.id,
        label: r.name,
        sub: pctText(r.pct) + (r.active ? '' : ' · inactivă'),
        inactive: !r.active,
        onClick: () => focusTo(go, 'flexible', { view: 'recipes', recipeId: r.id }),
      })),
    },
    {
      title: 'Familii (amestecul implicit)',
      items: usage.families.map((f) => ({
        key: f.id,
        label: f.name,
        sub: pctText(f.pct),
        onClick: () => focusTo(go, 'flexible', { familyId: f.id }),
      })),
    },
    {
      title: 'Repere configurate ale clienților',
      items: (clientRows || []).map((c) => ({
        key: c.clientId + c.productId,
        label: c.product,
        sub: c.client + ' · ' + pctText(c.pct),
        inactive: !c.active,
        onClick: () => focusTo(go, 'clients', { clientId: c.clientId, tab: 'products' }),
      })),
    },
  ];
}

/** Legăturile din produs / rețetă către materiile prime din Cheltuieli. */
export function MaterialLinks({ materials, list, fx, go, recipe, onRecipe, kind = 'flex' }) {
  if (!go) return null;
  return (
    <div className="material-links">
      <span className="muted">Materie primă în Cheltuieli:</span>
      {(list || []).map((m) => {
        let mat = materials.find((x) => x.id === m.materialId);
        if (!mat) return null;
        return (
          <button
            key={m.materialId}
            type="button"
            className="material-link"
            title="Deschide materia primă în Cheltuieli (preț, unde se mai folosește)"
            onClick={() => focusTo(go, 'expenses', { tab: 'materials', kind, materialId: m.materialId })}
          >
            {mat.name}
            {list.length > 1 && <small>{pctText(m.pct)}</small>}
            <small>
              {mat.eurKg != null
                ? formatNumber(mat.eurKg, 3) +
                  ' €/kg' +
                  (fx ? ' · ' + formatNumber(mat.eurKg * fx, 2) + ' lei/kg' : '')
                : 'preț necompletat'}
            </small>
            <ArrowRightIcon size={11} />
          </button>
        );
      })}
      {recipe && (
        <button type="button" className="material-link recipe" onClick={onRecipe} title="Deschide rețeta">
          Rețeta {recipe.name}
          <ArrowRightIcon size={11} />
        </button>
      )}
    </div>
  );
}

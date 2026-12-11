import * as React from 'react';
import { NegotiationsCard } from './NegotiationsPage';
import { PurchaseCard } from './purchase/PurchasePage';
import { ArrowRightIcon } from '../icons';
import { priceProduct, selectPreformOffer } from '../engine/pricing';
import { Field, UnitNumberInput } from '../components/ui/form-controls';
import { expenseUnits } from './ExpensesPage';
import { NAV_GROUPS, NAV_SUBS } from '../components/ui/app-header';
import { FLOW_SECTIONS, PAGE_INFO } from '../lib/pages';
import { formatNumber, segmentNames } from '../lib/format';
import './overview.css';

// 2.15.0 · Privirea de ansamblu: harta platformei. Fluxul de lucru (ordinea secțiunilor și ce înseamnă fiecare),
// apoi fiecare secție cu paginile ei, filele fiecărei pagini (aceleași ca în meniu) și starea: ce e complet și ce
// mai e de completat. Orice pagină sau filă se deschide direct de aici.

var n0 = (v) => formatNumber(v, 0);

/** Starea costurilor, din ediția în lucru: produse cu preț, pe secții de producție; preforme cu cost. */
function useCostStatus(e) {
  return React.useMemo(() => {
    let byFamily = {},
      priced = 0,
      active = 0;
    for (let p of e.products) {
      if (!p.active) continue;
      let ok = priceProduct(e, p, { county: 'vrancea', segment: 'distributor', delivery: 'exw' }).ok,
        f = (byFamily[p.family] ??= { ok: 0, all: 0 });
      (f.all++, active++);
      ok && (f.ok++, priced++);
    }
    let preforms = e.preforms.filter((f) => selectPreformOffer(e, f).selected).length;
    return { byFamily, priced, active, preforms };
  }, [e]);
}

export function OverviewPage({ state: e, edit: t, locked: n, go: r, items = [], summary = {} }) {
  let cost = useCostStatus(e),
    visible = new Set(items.map((i) => i.id)),
    byId = Object.fromEntries(items.map((i) => [i.id, i])),
    groups = NAV_GROUPS.filter((g) => FLOW_SECTIONS[g.key])
      .map((g) => ({
        ...g,
        ...FLOW_SECTIONS[g.key],
        pages: g.ids.filter((id) => visible.has(id)).map((id) => byId[id]),
      }))
      .filter((g) => g.pages.length),
    c = e.config || {},
    hour = c.days && c.hours ? (c.salary / c.days + c.meal) / c.hours : null,
    fs = e.flexSettings,
    ach = summary.ach,
    status = {
      expenses:
        'Curs ' +
        formatNumber(c.fx, 2) +
        ' lei/€ · energie ' +
        formatNumber(c.electricity, 2) +
        ' lei/kWh' +
        (hour ? ' · operator ' + formatNumber(hour, 2) + ' lei/oră' : '') +
        (fs ? ' · ' + fs.materials.length + ' materii prime, ' + (fs.recipes?.length || 0) + ' rețete' : ''),
      preforms:
        cost.preforms +
        ' din ' +
        e.preforms.length +
        ' preforme cu cost complet · ' +
        e.suppliers.length +
        ' furnizori',
      machines:
        (e.machines || []).filter((m) => m.active !== false).length +
        ' utilaje active din ' +
        (e.machines?.length || 0),
      flexible: fs
        ? fs.families.filter((f) => f.active !== false).length + ' familii active din ' + fs.families.length
        : null,
      costs: cost.priced + ' din ' + cost.active + ' variante active cu preț calculat',
      purchases:
        e.products.filter((p) => (p.model || e.categories?.[p.family]?.model) === 'purchase').length +
        ' produse cumpărate',
      policies: e.counties.length + ' județe · ' + Object.keys(segmentNames).length + ' categorii de clienți',
      versions: summary.activeName ? 'Activă: ' + summary.activeName : 'Nicio ediție activă',
      catalog: summary.activeName ? 'Prețuri din: ' + summary.activeName : null,
      offers: summary.quotes != null ? n0(summary.quotes) + ' oferte emise' : null,
      negotiations: summary.negotiated ? summary.negotiated + ' oferte cu prețuri negociate' : null,
      clients:
        summary.clients != null
          ? n0(summary.clients) +
            ' clienți' +
            (summary.clientsToFix
              ? ' · ' + summary.clientsToFix + ' de completat (ANAF sau adresă)'
              : ' · toți pot primi oferte')
          : null,
      'ach-home': ach ? ach.deAprobat + ' de aprobat · ' + (ach.deTrimis ?? 0) + ' de trimis' : null,
      'ach-prices': ach?.propuneri ? ach.propuneri + ' propuneri de preț de verificat' : null,
    },
    // Filele „Produse” arată câte variante au preț în fiecare secție de producție.
    subStatus = (page, k) => {
      if (page !== 'costs') return null;
      let f = cost.byFamily[k];
      return f ? f.ok + '/' + f.all : '0';
    },
    scrollTo = (k) =>
      document.getElementById('ov-' + k)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // 2.21.0 · Indicatorii de sus (ca în platforma Injecție): cifra mare, ce înseamnă și ce e de făcut; fiecare
  // deschide pagina lui. Apar doar indicatorii paginilor la care utilizatorul are acces.
  let kpis = [
    summary.quotes != null && {
      id: 'offers',
      n: n0(summary.quotes),
      label: 'Oferte emise',
      sub: summary.negotiated ? summary.negotiated + ' cu prețuri negociate' : 'fără prețuri negociate',
    },
    summary.clients != null && {
      id: 'clients',
      n: n0(summary.clients),
      label: 'Clienți',
      sub: summary.clientsToFix ? summary.clientsToFix + ' de completat (ANAF / adresă)' : 'toți pot primi oferte',
      tone: summary.clientsToFix ? 'amber' : '',
    },
    {
      id: 'costs',
      n: cost.priced + ' / ' + cost.active,
      label: 'Produse cu preț calculat',
      sub: cost.active - cost.priced ? cost.active - cost.priced + ' fără preț complet' : 'toate variantele active',
      tone: cost.active - cost.priced ? 'amber' : 'green',
    },
    {
      id: 'preforms',
      n: cost.preforms + ' / ' + e.preforms.length,
      label: 'Preforme cu cost',
      sub: e.suppliers.length + ' furnizori de preforme',
    },
    ach && {
      id: 'ach-home',
      n: n0(ach.deAprobat || 0),
      label: 'Achiziții de aprobat',
      sub: (ach.deTrimis ?? 0) + ' comenzi de trimis',
      tone: ach.deAprobat ? 'red' : '',
    },
    {
      id: 'versions',
      n: summary.activeName ? 'Activă' : '—',
      label: 'Ediția politicii',
      sub: summary.activeName || 'nicio ediție activă',
      tone: summary.activeName ? 'blue' : 'red',
      text: true,
    },
  ].filter((k) => k && visible.has(k.id));
  return (
    <div className="ov-page" data-overview>
      {kpis.length > 0 && (
        <div className="ov-kpis" data-ov-kpis>
          {kpis.map((k) => (
            <button
              key={k.id}
              type="button"
              className={'ov-kpi' + (k.tone ? ' ov-kpi-' + k.tone : '') + (k.text ? ' ov-kpi-text' : '')}
              data-ov-kpi={k.id}
              onClick={() => r?.(k.id)}
            >
              <b>{k.n}</b>
              <span>{k.label}</span>
              <small>{k.sub}</small>
            </button>
          ))}
        </div>
      )}
      <section className="ov-flow" aria-label="Fluxul de lucru">
        <div className="ov-flow-head">
          <h2>Fluxul de lucru</h2>
          <p>
            Fiecare secție folosește numai ce s-a stabilit în secțiunile dinaintea ei: costurile nu depind de
            vânzare, politica comercială se aplică peste costuri, achizițiile se compară cu politica, ofertele
            folosesc ediția activă a politicii, iar clienții adună ofertele și comenzile. Meniul are aceeași
            ordine.
          </p>
        </div>
        <ol className="ov-steps">
          {groups.map((g) => (
            <li key={g.key}>
              <button type="button" onClick={() => scrollTo(g.key)} data-ov-step={g.key}>
                <b>{g.step}</b>
                <span>{g.title}</span>
                <small>{g.what}</small>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <NegotiationsCard go={r} />
      <PurchaseCard state={e} go={r} />
      <div className="quick-params home-params">
        {[
          ['fx', 'Curs euro'],
          ['electricity', 'Energie'],
          ['salary', 'Cost lunar / operator'],
        ].map(([k, label]) => (
          <div key={k} className="quick-param">
            <Field label={label}>
              <UnitNumberInput
                unit={expenseUnits[k]}
                label={label}
                disabled={n}
                value={e.config[k]}
                onChange={(v) =>
                  t((s) => {
                    s.config[k] = v;
                  })
                }
              />
            </Field>
          </div>
        ))}
      </div>
      {groups.map((g) => (
        <section key={g.key} id={'ov-' + g.key} className="ov-section" data-ov-section={g.key}>
          <header className="ov-section-head">
            <span className="ov-step-no">{g.step}</span>
            <div>
              <h2>{g.title}</h2>
              <p>{g.detail}</p>
            </div>
          </header>
          <div className="ov-pages">
            {g.pages.map((i) => (
              <div key={i.id} className="ov-card" data-ov-page={i.id}>
                <button type="button" className="ov-card-title" onClick={() => r?.(i.id)}>
                  <i.icon size={16} />
                  <span>{i.label}</span>
                  <ArrowRightIcon size={14} className="ov-arrow" />
                </button>
                {PAGE_INFO[i.id] && <p>{PAGE_INFO[i.id]}</p>}
                {status[i.id] && <small className="ov-status">{status[i.id]}</small>}
                {NAV_SUBS[i.id] && (
                  <div className="ov-subs">
                    {NAV_SUBS[i.id].items.map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        data-ov-sub={i.id + ':' + k}
                        onClick={() => r?.(i.id, { [NAV_SUBS[i.id].key]: k })}
                      >
                        {label}
                        {subStatus(i.id, k) != null && <em>{subStatus(i.id, k)}</em>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

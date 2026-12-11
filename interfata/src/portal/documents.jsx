import * as React from 'react';
import { portalApi } from './api';
import { DownloadIcon, FileIcon, ShieldIcon } from './icons';

// 2.20.0 · Documentația produselor ofertate clientului: fișele de prezentare (RO / EN), dosarele PPWR (fișa tehnică,
// Anexa A, Declarația UE de conformitate, rapoartele de încercări) și documentele generale ale categoriei (catalog,
// fișele aparatelor). Clientul vede ultima revizie valabilă pentru el (varianta lui, dacă există). Descărcările se
// trec în jurnalul ELECTRIC.

var api = (path, q) => '../api/portal/' + path + '?' + new URLSearchParams(q).toString();
var LANG = { ro: 'RO', en: 'EN' };

function Links({ href, label }) {
  return (
    <span className="p-doc-actions">
      <a className="p-btn small" href={href} target="_blank" rel="noreferrer">
        Vezi
      </a>
      <a
        className="p-icon-btn"
        href={href + (href.includes('?') ? '&' : '?') + 'download=1'}
        aria-label={'Descarcă ' + label}
      >
        <DownloadIcon />
      </a>
    </span>
  );
}

// 2.24.0: și ca subcapitol al paginii „Documente” (embedded = fără titlul paginii).
export function DocumentsPage({ embedded = false }) {
  let [data, setData] = React.useState(null),
    [error, setError] = React.useState('');
  React.useEffect(() => {
    portalApi('ppwr').then(setData, (e) => setError(e.message));
  }, []);
  let pres = (data?.products || []).filter((p) => p.kind === 'presentation'),
    ppwr = (data?.products || []).filter((p) => p.kind === 'ppwr');
  return (
    <div className={embedded ? 'p-docs-tech' : 'p-wrap'}>
      {!embedded && (
        <div className="p-pagehead">
          <div className="p-pagehead-main">
            <span className="p-pagehead-icon" aria-hidden="true">
              <ShieldIcon size={18} />
            </span>
            <span className="p-eyebrow">Documente</span>
            <h1>Documentația produselor</h1>
            <p>
              Fișele de prezentare, fișele tehnice, declarațiile de conformitate și rapoartele de încercări
              ale produselor ofertate dumneavoastră, mereu în ultima revizie.
            </p>
          </div>
        </div>
      )}
      {error && <p className="p-error">{error}</p>}
      {!data && !error && <p className="p-muted">Se încarcă…</p>}
      {data && !data.products.length && !data.general.length && (
        <div className="p-empty">
          <span className="p-empty-icon">
            <ShieldIcon size={26} />
          </span>
          <h3>Nicio documentație deocamdată</h3>
          <p>Documentele apar aici pentru produsele ofertate de ELECTRIC, imediat ce sunt emise.</p>
        </div>
      )}
      {pres.length > 0 && (
        <section className="p-card p-pad p-docs">
          <h2>Fișe de prezentare</h2>
          <ul className="p-offer-list big">
            {pres.map((p) => (
              <li key={p.productId} data-portal-doc={p.productId}>
                <span className="p-offer-icon">
                  <FileIcon size={18} />
                </span>
                <span>
                  <b>{p.name}</b>
                  <small>
                    {p.catName} · {p.code}
                  </small>
                </span>
                <span className="p-doc-langs">
                  {p.docs.map((d) => (
                    <span key={d.type} className="p-doc-lang">
                      <small>
                        {LANG[d.lang] || d.lang} · Rev. {d.rev}
                      </small>
                      <Links
                        href={api('ppwr/pdf', { productId: p.productId, type: d.type })}
                        label={d.code}
                      />
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {ppwr.length > 0 && (
        <section className="p-card p-pad p-docs">
          <h2>Dosare PPWR · Regulamentul (UE) 2025/40</h2>
          {ppwr.map((p) => (
            <div key={p.productId} className="p-dossier" data-portal-doc={p.productId}>
              <div className="p-dossier-head">
                <span>
                  <b>{p.name}</b>
                  <small>
                    {p.catName} · {p.code}
                  </small>
                </span>
                <a className="p-btn small" href={api('ppwr/zip', { productId: p.productId })}>
                  <DownloadIcon /> Tot dosarul (ZIP)
                </a>
              </div>
              <ul className="p-offer-list">
                {p.docs.map((d) => (
                  <li key={d.type}>
                    <span className="p-offer-icon">
                      <FileIcon size={18} />
                    </span>
                    <span>
                      <b>{d.name}</b>
                      <small>
                        {d.code} · Revizia {d.rev} · {d.date}
                      </small>
                    </span>
                    <Links href={api('ppwr/pdf', { productId: p.productId, type: d.type })} label={d.code} />
                  </li>
                ))}
                {p.reports.map((r) => (
                  <li key={r.id}>
                    <span className="p-offer-icon ok">
                      <ShieldIcon size={18} />
                    </span>
                    <span>
                      <b>Raport de încercări nr. {r.number}</b>
                      <small>
                        {r.lab} · {r.date} · {r.analyses}
                        {r.annexes
                          ? ' · ' + r.annexes + (r.annexes === 1 ? ' anexă' : ' anexe') + ' (în arhiva ZIP)'
                          : ''}
                      </small>
                    </span>
                    <Links href={api('ppwr/report', { id: r.id })} label={'raportul ' + r.number} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
      {data?.general.length > 0 && (
        <section className="p-card p-pad p-docs">
          <h2>Documente generale</h2>
          <ul className="p-offer-list">
            {data.general.map((g) => (
              <li key={g.id} data-portal-general={g.id}>
                <span className="p-offer-icon">
                  <FileIcon size={18} />
                </span>
                <span>
                  <b>{g.name}</b>
                  <small>
                    {g.catName} · {LANG[g.lang] || g.lang} · Revizia {g.rev} · {g.date}
                  </small>
                </span>
                <Links href={api('ppwr/general', { id: g.id })} label={g.name} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// Documentele unui produs ofertat, pentru cardurile din „Produsele mele” (o singură cerere pe sesiune).
var cache = null;
export function useProductDocs() {
  let [map, setMap] = React.useState(null);
  React.useEffect(() => {
    cache ??= portalApi('ppwr').catch(() => ({ products: [] }));
    let live = true;
    cache.then((r) => live && setMap(Object.fromEntries(r.products.map((p) => ['p:' + p.productId, p]))));
    return () => {
      live = false;
    };
  }, []);
  return map || {};
}

/** Legăturile scurte spre documentele produsului (fișa de prezentare RO / EN, dosarul PPWR). */
export function ProductDocLinks({ doc }) {
  if (!doc) return null;
  return (
    <span className="p-doc-links">
      {doc.docs.map((d) => (
        <a
          key={d.type}
          className="p-btn small"
          href={api('ppwr/pdf', { productId: doc.productId, type: d.type })}
          target="_blank"
          rel="noreferrer"
        >
          <FileIcon size={14} /> {d.short}
        </a>
      ))}
    </span>
  );
}

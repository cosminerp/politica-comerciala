import * as React from 'react';
import { toast } from 'sonner';
import {
  ArrowRightIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  LoaderCircleIcon,
  OctagonXIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from '../icons';
import { Button } from '../components/ui/button-dialog';
import { apiRequest } from '../lib/format';
import { computePrice, withPricingBatch } from '../engine/pricing';
import './verify.css';

// 2.13.0 · Administrare → Verificare date & calcule. Serverul recalculează independent prețurile, totalurile ofertelor
// și ale comenzilor și verifică legăturile dintre date; browserul recalculează aceleași cazuri de preț cu motorul lui
// (prețurile din ofertare și cele de pe server trebuie să fie identice). Doar citire.

var nf = new Intl.NumberFormat('ro-RO');
var SHOWN = 8;

/** Aceleași cazuri de preț, calculate în browser și comparate cu serverul (net, cu TVA, eroare). */
export function browserParity(state, parity) {
  if (!state || !parity) return null;
  let byId = new Map(state.products.map((p) => [p.id, p])),
    diff = [],
    same = 0;
  withPricingBatch(state, () => {
    for (let c of parity.cases) {
      let p = byId.get(c.id),
        r = p ? computePrice(state, p, c.ctx, false) : { ok: false, error: 'Produs lipsă în browser.' },
        close = (a, b) => Math.abs((a || 0) - (b || 0)) <= 1e-9 * Math.max(1, Math.abs(a || 0)),
        ok = r.ok === c.ok && (!c.ok || (close(r.net, c.net) && close(r.gross, c.gross)));
      ok ? same++ : diff.length < 20 && diff.push({ c, r, name: p?.name || c.id });
    }
  });
  return { total: parity.cases.length, same, diff };
}

function Kpi({ label, value, tone, sub }) {
  return (
    <div className={'vf-kpi ' + (tone || '')}>
      <span>{label}</span>
      <b>{value}</b>
      {sub && <small>{sub}</small>}
    </div>
  );
}

function Level({ level }) {
  return level === 'error' ? (
    <OctagonXIcon size={16} className="vf-ico err" aria-label="Eroare" />
  ) : (
    <TriangleAlertIcon size={16} className="vf-ico warn" aria-label="Avertisment" />
  );
}

function Section({ s, filter, onOpen }) {
  let issues = s.issues.filter((i) => filter === 'all' || i.level === filter),
    [all, setAll] = React.useState(false),
    [open, setOpen] = React.useState(s.errors > 0 || s.warnings > 0),
    hidden = s.errors + s.warnings - s.issues.length,
    tone = s.errors ? 'err' : s.warnings ? 'warn' : 'ok';
  if (filter !== 'all' && !issues.length) return null;
  return (
    <section className={'vf-sec ' + tone} data-verify-section={s.key}>
      <button type="button" className="vf-sec-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        {tone === 'ok' ? (
          <CircleCheckIcon size={18} className="vf-ico ok" />
        ) : (
          <Level level={tone === 'err' ? 'error' : 'warning'} />
        )}
        <span className="vf-sec-title">
          <b>{s.title}</b>
          <small>{s.about}</small>
        </span>
        <span className="vf-sec-counts">
          <span>{nf.format(s.checks)} verificări</span>
          {s.errors > 0 && (
            <span className="vf-chip err">
              {nf.format(s.errors)} {s.errors === 1 ? 'eroare' : 'erori'}
            </span>
          )}
          {s.warnings > 0 && (
            <span className="vf-chip warn">
              {nf.format(s.warnings)} {s.warnings === 1 ? 'avertisment' : 'avertismente'}
            </span>
          )}
          {!s.errors && !s.warnings && <span className="vf-chip ok">Corect</span>}
        </span>
        <ChevronDownIcon size={16} className={'vf-caret' + (open ? ' open' : '')} />
      </button>
      {open && issues.length > 0 && (
        <ul className="vf-issues">
          {(all ? issues : issues.slice(0, SHOWN)).map((i, k) => (
            <li key={k} className={i.level}>
              <Level level={i.level} />
              <span className="vf-text">{i.text}</span>
              {i.link && (
                <button
                  type="button"
                  className="vf-link"
                  data-link-kind={i.link.kind}
                  onClick={() => onOpen(i.link)}
                >
                  Deschide
                  <ArrowRightIcon size={13} />
                </button>
              )}
            </li>
          ))}
          {issues.length > SHOWN && (
            <li className="vf-more">
              <button type="button" onClick={() => setAll(!all)}>
                {all ? 'Arată mai puține' : 'Arată toate (' + issues.length + ')'}
              </button>
            </li>
          )}
          {hidden > 0 && all && (
            <li className="vf-more">
              <small>
                Încă {hidden} rânduri asemănătoare nu sunt afișate; corectează-le pe acestea și rulează din
                nou.
              </small>
            </li>
          )}
        </ul>
      )}
      {open && !issues.length && (
        <p className="vf-clean">Toate verificările din această secțiune au trecut.</p>
      )}
    </section>
  );
}

export function VerifyPage({ editionId, state, onOpen }) {
  let [res, setRes] = React.useState(null),
    [busy, setBusy] = React.useState(false),
    [filter, setFilter] = React.useState('all'),
    run = React.useCallback(async () => {
      setBusy(true);
      try {
        setRes(await apiRequest('verify', { editionId: editionId || null }));
      } catch (e) {
        toast.error(e.message);
      } finally {
        setBusy(false);
      }
    }, [editionId]);
  React.useEffect(() => {
    run();
  }, [run]);
  let parity = React.useMemo(
      () =>
        res?.parity && state && res.parity.editionId === editionId ? browserParity(state, res.parity) : null,
      [res, state, editionId],
    ),
    t = res?.totals,
    paritySame = parity && parity.same === parity.total;
  return (
    <div className="vf-page" data-verify-page>
      <div className="vf-bar">
        <div
          className={
            'vf-status ' +
            (!t ? '' : t.errors || (parity && !paritySame) ? 'err' : t.warnings ? 'warn' : 'ok')
          }
        >
          {!t ? (
            <LoaderCircleIcon size={20} className="spin" />
          ) : t.errors || (parity && !paritySame) ? (
            <OctagonXIcon size={20} />
          ) : t.warnings ? (
            <TriangleAlertIcon size={20} />
          ) : (
            <CircleCheckIcon size={20} />
          )}
          <div>
            <b data-verify-status>
              {!t
                ? 'Se verifică datele și calculele…'
                : t.errors
                  ? nf.format(t.errors) + ' erori de calcul sau de legătură între date'
                  : parity && !paritySame
                    ? 'Prețurile din browser diferă de cele de pe server'
                    : 'Calculele sunt corecte' + (t.warnings ? '; câteva date de completat' : '')}
            </b>
            <small>
              {t
                ? 'Verificat la ' +
                  new Date(res.at).toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' }) +
                  ' în ' +
                  String(res.seconds).replace('.', ',') +
                  ' s. Doar citire: nu se modifică nimic.'
                : 'Prețurile, ofertele, clienții și achizițiile, recalculate independent.'}
            </small>
          </div>
        </div>
        <Button variant="outline" onClick={run} disabled={busy}>
          {busy ? <LoaderCircleIcon className="spin" /> : <RefreshCwIcon />}
          Verifică din nou
        </Button>
      </div>
      {t && (
        <>
          <div className="vf-kpis">
            <Kpi label="Verificări" value={nf.format(t.checks)} />
            <Kpi label="Erori" value={nf.format(t.errors)} tone={t.errors ? 'err' : 'ok'} />
            <Kpi
              label="Avertismente"
              value={nf.format(t.warnings)}
              tone={t.warnings ? 'warn' : 'ok'}
              sub={t.warnings ? 'date de completat' : null}
            />
            <Kpi
              label="Browser = server"
              value={parity ? nf.format(parity.same) + ' / ' + nf.format(parity.total) : '—'}
              tone={parity ? (paritySame ? 'ok' : 'err') : ''}
              sub={parity ? 'cazuri de preț identice' : 'deschide ediția verificată'}
            />
          </div>
          <div className="vf-filter" role="tablist" aria-label="Filtru">
            {[
              ['all', 'Toate'],
              ['error', 'Erori'],
              ['warning', 'Avertismente'],
            ].map(([k, l]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={filter === k}
                onClick={() => setFilter(k)}
              >
                {l}
              </button>
            ))}
          </div>
          {parity && (
            <section className={'vf-sec ' + (paritySame ? 'ok' : 'err')} data-verify-section="parity">
              <div className="vf-sec-head static">
                {paritySame ? (
                  <CircleCheckIcon size={18} className="vf-ico ok" />
                ) : (
                  <OctagonXIcon size={18} className="vf-ico err" />
                )}
                <span className="vf-sec-title">
                  <b>Același calcul în browser și pe server</b>
                  <small>
                    Prețurile din ofertare (calculate în browser) față de cele de pe server, pe categorii de
                    clienți, transport, județe și cantități.
                  </small>
                </span>
                <span className="vf-sec-counts">
                  <span>{nf.format(parity.total)} cazuri</span>
                  <span className={'vf-chip ' + (paritySame ? 'ok' : 'err')}>
                    {paritySame ? 'Identice' : nf.format(parity.total - parity.same) + ' diferențe'}
                  </span>
                </span>
              </div>
              {parity.diff.length > 0 && (
                <ul className="vf-issues">
                  {parity.diff.map(({ c, r, name }, k) => (
                    <li key={k} className="error">
                      <Level level="error" />
                      <span className="vf-text">
                        {name} · {c.ctx.segment} · {c.ctx.delivery} · {nf.format(c.ctx.quantity)}: server{' '}
                        {c.ok ? c.net : c.error}, browser {r.ok ? r.net : r.error}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {res.sections.map((s) => (
            <Section key={s.key} s={s} filter={filter} onOpen={onOpen} />
          ))}
        </>
      )}
    </div>
  );
}

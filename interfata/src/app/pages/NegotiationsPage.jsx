import * as React from 'react';
import { toast } from 'sonner';
import './clients/clients.css';
import { ArrowUpRightIcon, CoinsIcon, SearchIcon } from '../icons';
import { ListHeader } from '../components/record/Record';
import { Button } from '../components/ui/button-dialog';
import { Input, NativeSelect, foldSearchText } from '../components/ui/form-controls';
import { apiRequest, formatNumber, segmentNames } from '../lib/format';

// Prețurile negociate sub politica comercială: pe client și produs, cu evoluția de la o variantă a politicii
// la alta (listă → negociat), minimul impus la renegociere și motivul agentului.

var day = (d) => new Date(d).toLocaleDateString('ro-RO');
var dec = (x) => (x.retail ? 2 : 4);
var money = (v, d) => formatNumber(v, d);
// „Politică comercială · octombrie 2026 · revizia 2” → „rev. 2” (numele întreg rămâne în titlu).
var shortEdition = (name) =>
  (name || '')
    .split('·')
    .pop()
    .trim()
    .replace(/^revizia/i, 'rev.');

export function NegotiationsPage({ onOpenOffer, go }) {
  let [items, setItems] = React.useState(null),
    [q, setQ] = React.useState(''),
    [agent, setAgent] = React.useState('all'),
    [period, setPeriod] = React.useState('all'),
    [onlyBelow, setOnlyBelow] = React.useState(false),
    [open, setOpen] = React.useState(null);
  React.useEffect(() => {
    apiRequest('negotiations')
      .then((r) => setItems(r.items))
      .catch((e) => (toast.error(e.message), setItems([])));
  }, []);
  let agents = React.useMemo(
      () => [...new Set((items || []).map((x) => x.byName).filter(Boolean))].sort(),
      [items],
    ),
    since = period === 'all' ? 0 : Date.now() - +period * 864e5,
    shown = (items || []).filter(
      (x) =>
        (agent === 'all' || x.byName === agent) &&
        new Date(x.date).getTime() >= since &&
        (!onlyBelow || x.belowFloor) &&
        foldSearchText(`${x.client} ${x.name} ${x.spec} ${x.number} ${x.reason}`).includes(foldSearchText(q)),
    ),
    // Pe client și produs: cea mai nouă negociere sus, evoluția în ordinea emiterii.
    groups = React.useMemo(() => {
      let map = new Map();
      for (let x of shown) {
        let k = (x.clientId || x.client) + '|' + x.key;
        map.has(k) || map.set(k, []);
        map.get(k).push(x);
      }
      return [...map.entries()].map(([k, list]) => ({ key: k, last: list[0], history: [...list].reverse() }));
    }, [items, q, agent, period, onlyBelow]),
    recent = (items || []).filter((x) => new Date(x.date).getTime() >= Date.now() - 30 * 864e5),
    avg = shown.length ? shown.reduce((s, x) => s + x.pct, 0) / shown.length : 0,
    conceded = shown.reduce((s, x) => s + x.conceded, 0),
    clients = new Set(shown.map((x) => x.clientId || x.client)).size;
  if (!items) return <p className="muted panel-pad">Se încarcă prețurile negociate…</p>;
  return (
    <div className="negotiations-page">
      <div className="neg-kpis">
        <div>
          <b>{shown.length}</b>
          <span>
            {shown.length === 1 ? 'poziție negociată în oferte' : 'poziții negociate în oferte'}
            {period === 'all' ? '' : ' în perioadă'}
          </span>
        </div>
        <div>
          <b>{recent.length}</b>
          <span>în ultimele 30 de zile</span>
        </div>
        <div>
          <b>{clients}</b>
          <span>{clients === 1 ? 'client' : 'clienți'}</span>
        </div>
        <div>
          <b>{formatNumber(avg * 100, 1)}%</b>
          <span>reducere medie față de listă</span>
        </div>
        <div>
          <b>{formatNumber(conceded, 0)} lei</b>
          <span>diferență față de listă, la cantitățile ofertate</span>
        </div>
      </div>
      <section className="panel">
        <ListHeader
          icon={CoinsIcon}
          tone="brand"
          title="Prețuri negociate"
          count={groups.length}
          unit={['produs negociat (client · produs)', 'produse negociate (client · produs)']}
          sort="cea mai recentă negociere"
        />
        <div className="neg-tools">
          <div className="client-search">
            <SearchIcon size={14} />
            <Input
              aria-label="Caută în prețurile negociate"
              placeholder="Caută client, produs, ofertă, motiv…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="neg-filter">
            <NativeSelect
              label="Agent"
              value={agent}
              onChange={setAgent}
              options={[
                { value: 'all', label: 'Toți agenții' },
                ...agents.map((a) => ({ value: a, label: a })),
              ]}
            />
          </div>
          <div className="neg-filter">
            <NativeSelect
              label="Perioada"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'all', label: 'Toată perioada' },
                { value: '30', label: 'Ultimele 30 de zile' },
                { value: '90', label: 'Ultimele 90 de zile' },
                { value: '365', label: 'Ultimul an' },
              ]}
            />
          </div>
          <label className="check-inline">
            <input type="checkbox" checked={onlyBelow} onChange={(e) => setOnlyBelow(e.target.checked)} />
            Doar sub minim (aprobate de administrator)
          </label>
        </div>
        {!groups.length ? (
          <p className="muted panel-pad">
            {items.length
              ? 'Nicio negociere pentru filtrele alese.'
              : 'Nicio ofertă cu preț negociat încă. Agenții cu drept de negociere (Echipă & acces) pot modifica prețul unei poziții înainte de emitere.'}
          </p>
        ) : (
          <table className="client-table neg-table">
            <thead>
              <tr>
                <th>Client / produs</th>
                <th className="num">Ultimul preț negociat</th>
                <th>Evoluție pe variante ale politicii</th>
                <th>Agent · ofertă</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => {
                let x = g.last,
                  d = dec(x);
                return (
                  <React.Fragment key={g.key}>
                    <tr className={open === g.key ? 'open' : undefined}>
                      <td>
                        <button className="row-link" onClick={() => setOpen(open === g.key ? null : g.key)}>
                          {x.client}
                        </button>
                        <b>{x.name}</b>
                        <small>{[x.spec, segmentNames[x.segment]].filter(Boolean).join(' · ')}</small>
                      </td>
                      <td className="num">
                        <b>
                          {money(x.price, d)} lei/{x.unit}
                        </b>
                        <small>
                          listă <s>{money(x.listPrice, d)}</s> · −{formatNumber(x.pct * 100, 1)}%
                        </small>
                        {x.floor != null && (
                          <small className={x.belowFloor ? 'flex-warn' : 'neg-floor'}>
                            {x.belowFloor ? 'sub minimul de ' : 'minim '}
                            {money(x.floor, d)}
                            {x.floorFrom?.increase
                              ? ' (' +
                                (x.floorFrom.increase > 0 ? '+' : '−') +
                                money(Math.abs(x.floorFrom.increase), d) +
                                ' listă)'
                              : ''}
                          </small>
                        )}
                      </td>
                      <td>
                        <div className="neg-chain">
                          {g.history.map((h, i) => (
                            <span
                              key={h.offerId + i}
                              className="neg-step"
                              title={h.edition + ' · ' + day(h.date)}
                            >
                              <b>{money(h.price, dec(h))}</b>
                              <small>
                                {shortEdition(h.edition)} · {day(h.date)} · listă {money(h.listPrice, dec(h))}
                              </small>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <small>
                          {x.byName} · {day(x.date)}
                        </small>
                        <button className="row-link" onClick={() => onOpenOffer?.(x.offerId)}>
                          {x.number} <ArrowUpRightIcon size={11} />
                        </button>
                        {x.reason && <small className="neg-reason">„{x.reason}”</small>}
                      </td>
                    </tr>
                    {open === g.key && (
                      <tr className="neg-detail">
                        <td colSpan={4}>
                          <table className="client-table">
                            <thead>
                              <tr>
                                <th>Data · ofertă</th>
                                <th>Varianta politicii</th>
                                <th className="num">Cantitate</th>
                                <th className="num">Listă</th>
                                <th className="num">Negociat</th>
                                <th>Minim la renegociere</th>
                                <th>Agent · motiv</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[...g.history].reverse().map((h, i) => (
                                <tr key={h.offerId + i}>
                                  <td>
                                    {day(h.date)}
                                    <button className="row-link" onClick={() => onOpenOffer?.(h.offerId)}>
                                      {h.number}
                                    </button>
                                  </td>
                                  <td>{h.edition}</td>
                                  <td className="num">
                                    {formatNumber(h.quantity, h.unit === 'kg' && h.quantity % 1 ? 2 : 0)}{' '}
                                    {h.unit}
                                  </td>
                                  <td className="num">{money(h.listPrice, dec(h))}</td>
                                  <td className="num">
                                    <b>{money(h.price, dec(h))}</b>
                                    <small>−{formatNumber(h.pct * 100, 1)}%</small>
                                  </td>
                                  <td>
                                    {h.floor == null ? (
                                      <small className="muted">prima negociere</small>
                                    ) : (
                                      <small className={h.belowFloor ? 'flex-warn' : undefined}>
                                        minim {money(h.floor, dec(h))} = {money(h.floorFrom.price, dec(h))} (
                                        {h.floorFrom.number}) {h.floorFrom.increase >= 0 ? '+' : '−'}{' '}
                                        {money(Math.abs(h.floorFrom.increase), dec(h))} diferență de listă
                                        {h.belowFloor ? ' · sub minim (administrator)' : ''}
                                      </small>
                                    )}
                                  </td>
                                  <td>
                                    <small>
                                      {h.byName}
                                      {h.reason ? ' · „' + h.reason + '”' : ''}
                                    </small>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      <p className="subtle-note">
        Regula la renegociere: prețul minim = prețul de listă de acum − reducerea de la ultima negociere a
        aceluiași produs la același client. Creșterile de cheltuieli dintre variantele politicii se transmit
        în preț. Dreptul de negociere se dă din{' '}
        <button className="text-link" onClick={() => go?.('team')}>
          Echipă & acces
        </button>
        .
      </p>
    </div>
  );
}

/** Pe pagina de ansamblu: ultimele prețuri negociate, cu salt la urmărire. */
export function NegotiationsCard({ go }) {
  let [items, setItems] = React.useState(null);
  React.useEffect(() => {
    apiRequest('negotiations')
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  }, []);
  if (!items) return null;
  let recent = items.filter((x) => new Date(x.date).getTime() >= Date.now() - 30 * 864e5),
    avg = recent.length ? recent.reduce((s, x) => s + x.pct, 0) / recent.length : 0;
  return (
    <section className="panel neg-card">
      <div className="neg-card-head">
        <div>
          <h2>Prețuri negociate sub politică</h2>
          <p className="muted">
            {recent.length
              ? recent.length +
                ' poziții în ultimele 30 de zile · reducere medie ' +
                formatNumber(avg * 100, 1) +
                '%'
              : items.length
                ? 'Nicio negociere în ultimele 30 de zile.'
                : 'Nicio negociere încă.'}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => go?.('negotiations')}>
          Evoluția negocierilor
          <ArrowUpRightIcon size={13} />
        </Button>
      </div>
      {items.length > 0 && (
        <div className="neg-card-list">
          {items.slice(0, 5).map((x, i) => (
            <span key={x.offerId + i}>
              <b>{x.client}</b> · {x.name} · {money(x.price, dec(x))} lei/{x.unit}{' '}
              <small>
                (listă {money(x.listPrice, dec(x))}, −{formatNumber(x.pct * 100, 1)}%) · {x.byName} ·{' '}
                {day(x.date)}
              </small>
              {x.belowFloor && <small className="flex-warn"> · sub minim</small>}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

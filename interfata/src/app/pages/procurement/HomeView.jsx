import { RelatedCard, Timeline } from '../../components/record/Record';
import {
  ActivityIcon,
  ClipboardCheckIcon,
  CoinsIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
  TruckIcon,
} from '../../icons';
import {
  ErrorBox,
  Kpi,
  Loading,
  MonthBars,
  StatusBadge,
  dateRo,
  dateTimeRo,
  fmt,
  money,
  useAch,
  useAchLoad,
} from './ach-common';
import { PolicyTag, perUnit, reportDiff } from './policy';

// Acasă (achiziții): ce trebuie făcut acum (aprobări, trimiteri, confirmări, întârzieri, propuneri de preț),
// ce cumpărăm peste politica comercială, livrările din următoarele 14 zile, valoarea pe luni și activitatea recentă.

export function HomeView() {
  let { open: openRecord, go } = useAch(),
    [d, reload, error] = useAchLoad('dashboard'),
    view = (v) => openRecord('orders-view', v);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!d) return <Loading />;
  let k = d.kpi,
    OrderRows = ({ list, empty, date = 'due' }) =>
      list.length ? (
        <ul className="ach-mini-list">
          {list.map((o) => (
            <li key={o.id}>
              <div>
                <button type="button" className="ach-link" onClick={() => openRecord('order', o.id)}>
                  {o.number} · {o.supplierName}
                </button>
                <small>
                  {date === 'submitted' ? 'trimisă ' + dateRo(o.submittedAt) : 'livrare ' + dateRo(o.due)} ·{' '}
                  {money(o.totalNet, o.currency)}
                </small>
              </div>
              <StatusBadge status={o.status} order={o} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rec-empty">{empty}</p>
      );
  return (
    <div className="ach-home">
      <div className="ach-kpis">
        <Kpi
          value={k.deAprobat}
          label="de aprobat"
          tone={k.deAprobat ? 'amber' : ''}
          onClick={() => view('aprobare')}
          hint={k.ciorne ? k.ciorne + (k.ciorne === 1 ? ' ciornă în lucru' : ' ciorne în lucru') : undefined}
        />
        <Kpi
          value={k.deTrimis}
          label="aprobate, de trimis"
          tone={k.deTrimis ? 'blue' : ''}
          onClick={() => view('de_trimis')}
        />
        <Kpi value={k.neconfirmate} label="neconfirmate de furnizor" onClick={() => view('neconfirmate')} />
        <Kpi
          value={k.bat}
          label="BAT de aprobat / grafică lipsă"
          tone={k.bat ? 'amber' : ''}
          onClick={() => view('bat')}
        />
        <Kpi
          value={k.intarziate}
          label="întârziate"
          tone={k.intarziate ? 'red' : ''}
          onClick={() => view('intarziate')}
        />
        <Kpi
          value={k.modificari}
          label="cu modificări de la furnizor"
          tone={k.modificari ? 'amber' : ''}
          onClick={() => view('modificari')}
        />
        <Kpi
          value={k.propuneri}
          label="prețuri propuse"
          tone={k.propuneri ? 'amber' : ''}
          onClick={() => openRecord('prices-tab', 'propus')}
        />
        <Kpi
          value={k.pestePolitica}
          label="articole peste politica comercială"
          tone={k.pestePolitica ? 'red' : ''}
          hint={
            k.pestePoliticaEur > 0
              ? money(k.pestePoliticaEur, '€') + ' plătit peste, în 6 luni'
              : 'ultimele 6 luni'
          }
          onClick={() => go('ach-reports')}
        />
        <Kpi
          value={money(k.valoareLuna, '€')}
          label="comandat luna aceasta"
          hint="valoare aprobată, fără TVA"
          onClick={() => go('ach-reports')}
        />
        <Kpi
          value={k.expira}
          label="prețuri care expiră în 14 zile"
          tone={k.expira ? 'amber' : ''}
          onClick={() => openRecord('prices-tab', 'expira')}
        />
      </div>
      <div className="ach-home-grid">
        <div className="ach-home-col">
          <RelatedCard
            icon={ClipboardCheckIcon}
            tone="orange"
            title="De aprobat"
            count={d.lists.aprobare.length}
          >
            <OrderRows
              list={d.lists.aprobare}
              empty="Nicio comandă în așteptarea aprobării."
              date="submitted"
            />
          </RelatedCard>
          <RelatedCard
            icon={TriangleAlertIcon}
            tone="brand"
            title="Necesită acțiune"
            count={d.lists.actiuni.length}
          >
            <OrderRows
              list={d.lists.actiuni}
              empty="Nimic de făcut: nicio comandă aprobată netrimisă, respinsă sau cu modificări."
            />
          </RelatedCard>
          <RelatedCard
            icon={TriangleAlertIcon}
            tone="brand"
            title="Întârziate"
            count={d.lists.intarziate.length}
          >
            <OrderRows list={d.lists.intarziate} empty="Nicio livrare întârziată." />
          </RelatedCard>
          <RelatedCard
            icon={TruckIcon}
            tone="blue"
            title="Livrări în următoarele 14 zile"
            count={d.lists.livrari.length}
          >
            <OrderRows
              list={d.lists.livrari}
              empty="Nicio livrare programată în următoarele două săptămâni."
            />
          </RelatedCard>
        </div>
        <div className="ach-home-col">
          <RelatedCard icon={CoinsIcon} tone="green" title="Valoarea comenzilor (ultimele 6 luni)">
            <MonthBars months={d.months} />
            <p className="ach-fine">
              EUR, comenzi aprobate. Curs EUR {fmt(d.fx.eur)} lei{' '}
              {d.fx.fromEdition ? 'din politica comercială' : '(implicit)'}
              {d.fx.edition ? ' · ' + d.fx.edition : ''} · USD {fmt(d.fx.usd)} lei ({d.fx.usdSource}
              {d.fx.usdDate ? ', ' + dateRo(d.fx.usdDate) : ''}) · TVA {fmt(d.fx.vat, 2)}%
            </p>
          </RelatedCard>
          <RelatedCard
            icon={ShieldCheckIcon}
            tone="brand"
            title="Peste politica comercială"
            count={k.pestePolitica}
          >
            {d.lists.politica.length ? (
              <ul className="ach-mini-list">
                {d.lists.politica.map((r) => (
                  <li key={r.productId}>
                    <div>
                      <button
                        type="button"
                        className="ach-link"
                        onClick={() => openRecord('product', r.productId)}
                      >
                        {r.name}
                      </button>
                      <small>
                        {r.best ? r.best.supplierName + ': ' + perUnit(r.best.eurUnit, r.unit) : ''}
                        {r.policy?.eurUnit != null ? ' · politică ' + perUnit(r.policy.eurUnit, r.unit) : ''}
                      </small>
                    </div>
                    <PolicyTag above diffPct={reportDiff(r)[0]} short={reportDiff(r)[0] != null} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rec-empty">Nimic peste politica comercială în ultimele 6 luni.</p>
            )}
            {d.lists.politica.length > 0 && (
              <p className="ach-fine">
                Cere discount sau oferte noi din „Rapoarte”.
                <button type="button" className="ach-link" onClick={() => go('ach-reports')}>
                  Vezi analiza
                </button>
              </p>
            )}
          </RelatedCard>
          <RelatedCard
            icon={CoinsIcon}
            tone="green"
            title="Prețuri propuse de furnizori"
            count={d.lists.propuneri.length}
          >
            {d.lists.propuneri.length ? (
              <ul className="ach-mini-list">
                {d.lists.propuneri.map((x) => {
                  let pct = x.baseEurUnit ? ((x.normEurUnit - x.baseEurUnit) / x.baseEurUnit) * 100 : null;
                  return (
                    <li key={x.id}>
                      <div>
                        <button
                          type="button"
                          className="ach-link"
                          onClick={() => openRecord('product', x.productId)}
                        >
                          {x.productName}
                        </button>
                        <small>
                          {x.supplierName}: {x.display}
                          {pct != null ? ' (' + (pct > 0 ? '+' : '') + fmt(pct, 1) + '%)' : ''}
                        </small>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rec-empty">Nicio propunere în așteptare.</p>
            )}
          </RelatedCard>
          <RelatedCard
            icon={ActivityIcon}
            tone="slate"
            title="Activitate recentă"
            count={d.lists.activitate.length}
          >
            <Timeline
              limit={8}
              items={d.lists.activitate.map((e, i) => ({
                id: i,
                title: e.message,
                meta: dateTimeRo(e.at),
                sub: (e.title ? e.title + ' · ' : '') + e.actor,
                tone: e.kind === 'user' ? 'neutral' : 'blue',
              }))}
            />
          </RelatedCard>
        </div>
      </div>
    </div>
  );
}

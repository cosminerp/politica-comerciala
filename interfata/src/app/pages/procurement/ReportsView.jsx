import * as React from 'react';
import { Field, Input } from '../../components/ui/form-controls';
import { RecordSection } from '../../components/record/Record';
import { DownloadIcon } from '../../icons';
import {
  DataTable,
  ErrorBox,
  Loading,
  MonthBars,
  dateRo,
  fmt,
  money,
  unitLabel,
  useAch,
  useAchLoad,
} from './ach-common';
import { PolicyReport } from './policy';

// Rapoarte: achizițiile față de politica comercială, valoarea comandată (pe luni, furnizori, categorii),
// evoluția prețurilor, diferențele la recepție, exporturi CSV.

export function ReportsView() {
  let { open: openRecord } = useAch(),
    [from, setFrom] = React.useState(''),
    [to, setTo] = React.useState(''),
    [d, reload, error] = useAchLoad('reports?from=' + from + '&to=' + to),
    maxCat = Math.max(1, ...(d?.byCategory || []).map((c) => c.value));
  return (
    <div className="ach-reports">
      <div className="panel ach-report-head">
        <Field label="De la">
          <Input type="date" value={from || d?.from || ''} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Până la">
          <Input type="date" value={to || d?.to || ''} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <div className="ach-report-total">
          <small>Comandat în perioadă (aprobat, fără TVA)</small>
          <b>{d ? money(d.total, '€') : '…'}</b>
          <small>{d ? d.orders + (d.orders === 1 ? ' comandă' : ' comenzi') : ''}</small>
        </div>
        <div className="ach-exports">
          <small>Export CSV (Excel)</small>
          {[
            ['comenzi', 'Comenzi'],
            ['linii', 'Linii de comandă'],
            ['preturi', 'Prețuri'],
            ['furnizori', 'Furnizori'],
            ['produse', 'Produse'],
          ].map(([k, l]) => (
            <a key={k} className="rec-btn neutral" href={'api/ach/export?type=' + k}>
              <DownloadIcon size={13} /> {l}
            </a>
          ))}
        </div>
      </div>
      {error && <ErrorBox error={error} onRetry={reload} />}
      {!d ? (
        <Loading />
      ) : (
        <>
          <RecordSection id="ach-rep-policy" title="Achiziții față de politica comercială">
            <PolicyReport from={d.from} to={d.to} />
          </RecordSection>
          <RecordSection id="ach-rep-months" title="Valoarea comenzilor pe luni (EUR)">
            <MonthBars months={d.months} />
          </RecordSection>
          <div className="ach-two">
            <RecordSection id="ach-rep-sup" title="Pe furnizori" count={d.bySupplier.length}>
              <DataTable
                rows={d.bySupplier}
                rowKey={(r) => r.supplierId}
                onOpen={(r) => openRecord('supplier', r.supplierId)}
                empty="Nicio comandă aprobată în perioadă."
                columns={[
                  {
                    key: 'n',
                    label: 'Furnizor',
                    render: (r) => (
                      <span className="ach-cell-main">
                        {r.name}
                        <small>{r.orders === 1 ? '1 comandă' : r.orders + ' comenzi'}</small>
                      </span>
                    ),
                  },
                  {
                    key: 'p',
                    label: 'La timp',
                    render: (r) => (r.perf?.onTimePct != null ? r.perf.onTimePct + '%' : '—'),
                  },
                  { key: 'v', label: 'Valoare', num: true, render: (r) => money(r.value, '€') },
                ]}
              />
            </RecordSection>
            <RecordSection id="ach-rep-cat" title="Pe categorii" count={d.byCategory.length}>
              {d.byCategory.length ? (
                <ul className="ach-hbars">
                  {d.byCategory.map((c) => (
                    <li key={c.categoryId}>
                      <span>{c.name}</span>
                      <i style={{ width: (c.value / maxCat) * 100 + '%' }} />
                      <b>{money(c.value, '€')}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Fără date în perioadă.</p>
              )}
            </RecordSection>
          </div>
          <RecordSection
            id="ach-rep-prices"
            title="Evoluția prețurilor în perioadă"
            count={d.priceChanges.length}
          >
            <DataTable
              rows={d.priceChanges}
              rowKey={(r) => r.productId + r.supplierName}
              onOpen={(r) => openRecord('product', r.productId)}
              empty="Nicio modificare de preț în perioadă."
              columns={[
                {
                  key: 'p',
                  label: 'Produs',
                  render: (r) => (
                    <span className="ach-cell-main">
                      {r.productName}
                      <small>
                        {r.supplierName} · {dateRo(r.date)}
                      </small>
                    </span>
                  ),
                },
                {
                  key: 'f',
                  label: 'De la',
                  num: true,
                  render: (r) => fmt(r.from) + ' €/' + unitLabel(r.unit),
                },
                { key: 't', label: 'La', num: true, render: (r) => fmt(r.to) + ' €/' + unitLabel(r.unit) },
                {
                  key: 'x',
                  label: 'Variație',
                  num: true,
                  render: (r) => (
                    <b className={r.pct > 0 ? 'ach-up' : 'ach-down'}>
                      {(r.pct > 0 ? '+' : '') + fmt(r.pct, 1)}%
                    </b>
                  ),
                },
              ]}
            />
          </RecordSection>
          <RecordSection id="ach-rep-diff" title="Diferențe la recepție" count={d.differences.length}>
            <DataTable
              rows={d.differences}
              rowKey={(r) => r.orderId + r.description}
              onOpen={(r) => openRecord('order', r.orderId)}
              empty="Nicio diferență de cantitate, preț sau calitate."
              columns={[
                {
                  key: 'o',
                  label: 'Comanda',
                  render: (r) => (
                    <span className="ach-cell-main">
                      {r.number}
                      <small>{r.supplierName}</small>
                    </span>
                  ),
                },
                { key: 'p', label: 'Produs', render: (r) => r.description },
                {
                  key: 'q',
                  label: 'Cantitate',
                  num: true,
                  render: (r) => (
                    <span className="ach-cell-main num">
                      {fmt(r.received, 3)} / {fmt(r.qty, 3)} {unitLabel(r.unit)}
                      {Math.abs(r.qtyDiff) > 1e-9 && (
                        <small className={r.qtyDiff < 0 ? 'ach-up' : ''}>
                          {(r.qtyDiff > 0 ? '+' : '') + fmt(r.qtyDiff, 3)}
                        </small>
                      )}
                    </span>
                  ),
                },
                {
                  key: 'x',
                  label: 'Preț facturat',
                  num: true,
                  render: (r) =>
                    r.priceDiffPct != null
                      ? (r.priceDiffPct > 0 ? '+' : '') + fmt(r.priceDiffPct, 2) + '%'
                      : '—',
                },
                { key: 'n', label: 'Neconforme', num: true, render: (r) => r.nonconform || '—' },
              ]}
            />
          </RecordSection>
        </>
      )}
    </div>
  );
}

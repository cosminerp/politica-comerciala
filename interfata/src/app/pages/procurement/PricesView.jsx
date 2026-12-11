import * as React from 'react';
import { Input } from '../../components/ui/form-controls';
import { Badge, ListHeader } from '../../components/record/Record';
import { CoinsIcon, PlusIcon } from '../../icons';
import { useFocus, useSubnav } from '../../lib/focus';
import {
  DataTable,
  ErrorBox,
  Loading,
  achApi,
  act,
  dateRo,
  fmt,
  unitLabel,
  useAch,
  useAchLoad,
} from './ach-common';
import { PriceDialog } from './ProductsView';
import { PolicyTag } from './policy';

// Prețurile furnizorilor: active, propuse de furnizori (de acceptat sau respins cu motiv), care expiră, arhivate.

var TABS = [
  ['activ', 'Active'],
  ['propus', 'Propuse de furnizori'],
  ['expira', 'Expiră în 14 zile'],
  ['arhivat', 'Arhivate'],
  ['respins', 'Respinse'],
  ['toate', 'Toate'],
];

export function PricesView() {
  let { boot, open: openRecord, refreshBoot } = useAch(),
    [tab, setTab] = React.useState('activ'),
    [q, setQ] = React.useState(''),
    [cat, setCat] = React.useState(''),
    [edit, setEdit] = React.useState(null),
    [notes, setNotes] = React.useState({}),
    [data, reload, error] = useAchLoad('prices?status=' + tab + (cat ? '&categoryId=' + cat : '')),
    rows = (data?.prices || []).filter(
      (x) =>
        !q ||
        (x.productName + ' ' + x.supplierName + ' ' + (x.productCode || '') + ' ' + (x.supplierCode || ''))
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
  useFocus('ach-prices', (t) => t.tab && setTab(t.tab));
  useSubnav('ach-prices', tab);
  async function decide(x, decision) {
    (await act(
      () => achApi('price/decide', { id: x.id, decision, note: notes[x.id] || '' }),
      decision === 'aproba' ? 'Prețul propus a fost acceptat.' : 'Propunerea a fost respinsă.',
    )) && (reload(), refreshBoot());
  }
  return (
    <section className="panel ach-list">
      <ListHeader
        icon={CoinsIcon}
        tone="green"
        title={'Prețuri · ' + TABS.find((t) => t[0] === tab)[1].toLowerCase()}
        count={data ? rows.length : null}
        unit={['preț', 'prețuri']}
        sort="produs"
        actions={
          boot.me.can.edit && (
            <button type="button" className="rec-btn brand" onClick={() => setEdit({})}>
              <PlusIcon size={14} /> Preț nou
            </button>
          )
        }
      >
        <Input
          className="rec-search"
          placeholder="Caută produs, furnizor, cod…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută prețuri"
        />
        <select
          className="native-choice"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          aria-label="Categorie"
        >
          <option value="">Toate categoriile</option>
          {boot.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </ListHeader>
      <select
        className="native-choice ach-views-select"
        value={tab}
        onChange={(e) => setTab(e.target.value)}
        aria-label="Vederea listei"
      >
        {TABS.map(([k, label]) => (
          <option key={k} value={k}>
            {label}
          </option>
        ))}
      </select>
      <div className="ach-views" role="tablist" aria-label="Stare prețuri">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
            {label}
            {k === 'propus' && boot.counts.propuneri > 0 && (
              <small className="hot">{boot.counts.propuneri}</small>
            )}
          </button>
        ))}
      </div>
      {error && <ErrorBox error={error} onRetry={reload} />}
      {!data ? (
        <Loading />
      ) : (
        <DataTable
          rows={rows}
          onOpen={tab === 'propus' ? undefined : (x) => openRecord('product', x.productId)}
          empty={
            tab === 'propus' ? 'Nicio propunere de preț în așteptare.' : 'Niciun preț în această vedere.'
          }
          columns={[
            {
              key: 'p',
              label: 'Produs',
              render: (x) => (
                <span className="ach-cell-main">
                  <button
                    type="button"
                    className="ach-link"
                    onClick={() => openRecord('product', x.productId)}
                  >
                    {x.productName}
                  </button>
                  <small>
                    {[x.productCode, x.supplierCode && 'cod furnizor ' + x.supplierCode]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
              ),
            },
            {
              key: 's',
              label: 'Furnizor',
              render: (x) => (
                <span className="ach-cell-main">
                  <button
                    type="button"
                    className="ach-link"
                    onClick={() => openRecord('supplier', x.supplierId)}
                  >
                    {x.supplierName}
                  </button>
                  <small>
                    {x.validFrom ? 'din ' + dateRo(x.validFrom) : ''}
                    {x.validTo ? ' până la ' + dateRo(x.validTo) : ''}
                    {x.status === 'propus' && x.proposedByName ? ' · propus de ' + x.proposedByName : ''}
                  </small>
                </span>
              ),
            },
            {
              key: 'd',
              label: 'Preț',
              num: true,
              render: (x) => (
                <span className="ach-cell-main num">
                  {x.display}
                  {x.status === 'propus' && x.baseDisplay && <small>acum {x.baseDisplay}</small>}
                  {x.status !== 'activ' && x.status !== 'propus' && <Badge>{x.status}</Badge>}
                  {x.expired && <Badge tone="red">expirat</Badge>}
                </span>
              ),
            },
            {
              key: 'n',
              label: '€ / UM',
              num: true,
              render: (x) => {
                let pct =
                  x.status === 'propus' && x.baseEurUnit
                    ? ((x.normEurUnit - x.baseEurUnit) / x.baseEurUnit) * 100
                    : null;
                return (
                  <span className="ach-cell-main num">
                    {fmt(x.normEurUnit)} €/{unitLabel(x.productUnit)}
                    {pct != null && (
                      <small className={pct > 0 ? 'ach-up' : 'ach-down'}>
                        {(pct > 0 ? '+' : '') + fmt(pct, 1)}% față de acum
                      </small>
                    )}
                    <PolicyTag above={x.policyAbove} diffPct={x.policyDiffPct} />
                  </span>
                );
              },
            },
            tab === 'propus' && boot.me.can.edit
              ? {
                  key: 'a',
                  label: 'Decizie',
                  render: (x) => (
                    <div className="ach-decide">
                      <Input
                        placeholder="Motiv (la respingere)"
                        value={notes[x.id] || ''}
                        onChange={(e) => setNotes((n) => ({ ...n, [x.id]: e.target.value }))}
                        aria-label="Motivul deciziei"
                      />
                      <button type="button" className="rec-btn brand" onClick={() => decide(x, 'aproba')}>
                        Acceptă
                      </button>
                      <button type="button" className="rec-btn neutral" onClick={() => decide(x, 'respinge')}>
                        Respinge
                      </button>
                    </div>
                  ),
                }
              : null,
          ].filter(Boolean)}
        />
      )}
      {edit && (
        <PriceDialog
          initial={edit}
          onClose={() => setEdit(null)}
          onSaved={() => {
            setEdit(null);
            reload();
          }}
        />
      )}
    </section>
  );
}

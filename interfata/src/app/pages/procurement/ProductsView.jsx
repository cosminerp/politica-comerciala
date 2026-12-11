import * as React from 'react';
import { Button } from '../../components/ui/button-dialog';
import { CheckboxField, Field, Input, Textarea } from '../../components/ui/form-controls';
import {
  Badge,
  FieldGrid,
  FieldItem,
  ListHeader,
  RecordHeader,
  RecordLayout,
  RecordSection,
  RelatedCard,
  Timeline,
} from '../../components/record/Record';
import {
  ActivityIcon,
  ClipboardCheckIcon,
  CoinsIcon,
  CopyIcon,
  FactoryIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  XIcon,
} from '../../icons';
import { useFocus } from '../../lib/focus';
import {
  BackLink,
  DataTable,
  ErrorBox,
  Loading,
  PriceChart,
  StatusBadge,
  SyncNote,
  achApi,
  act,
  dateRo,
  dateTimeRo,
  fmt,
  numInput,
  parseNum,
  qtyKind,
  today,
  unitLabel,
  useAch,
  useAchLoad,
} from './ach-common';
import { Files } from './OrdersView';
import { PolicyCard, PolicySelect, PolicyTag, RfqDialog } from './policy';
import { Modal } from './SuppliersView';

// Materialele și produsele cumpărate: categorii cu câmpuri proprii, comparatorul de prețuri, evoluția prețului,
// legătura cu politica comercială (costul nostru de fabricație lângă prețul concurentului).

export function ProductsView() {
  let { boot } = useAch(),
    [sel, setSel] = React.useState(null),
    [form, setForm] = React.useState(null),
    [q, setQ] = React.useState(''),
    [cat, setCat] = React.useState(''),
    [filter, setFilter] = React.useState('1'),
    [data, reload, error] = useAchLoad(
      sel
        ? null
        : 'products?active=' +
            (filter === 'noprice' ? '1&noPrice=1' : filter) +
            (cat ? '&categoryId=' + cat : ''),
    ),
    rows = (data?.products || []).filter(
      (p) =>
        !q ||
        (p.name + ' ' + (p.code || '') + ' ' + (p.codComercial || '') + ' ' + (p.codWinmentor || ''))
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
  useFocus('ach-products', (t) => t.id && setSel(t.id));
  if (sel) return <ProductRecord key={sel} id={sel} onBack={() => setSel(null)} />;
  return (
    <section className="panel ach-list">
      <ListHeader
        icon={PackageIcon}
        tone="teal"
        title="Materiale & produse"
        count={data ? rows.length : null}
        unit={['produs', 'produse']}
        sort="categorie, nume"
        actions={
          boot.me.can.edit && (
            <button
              type="button"
              className="rec-btn brand"
              onClick={() => setForm({ categoryId: cat || boot.categories[0]?.id })}
            >
              <PlusIcon size={14} /> Produs nou
            </button>
          )
        }
      >
        <Input
          className="rec-search"
          placeholder="Caută denumire, cod, cod WinMentor…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută produse"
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
              {c.name} ({c.products})
            </option>
          ))}
        </select>
        <select
          className="native-choice"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Filtru"
        >
          <option value="1">Active</option>
          <option value="noprice">Fără preț</option>
          <option value="0">Inactive</option>
          <option value="all">Toate</option>
        </select>
      </ListHeader>
      <SyncNote />
      {error && <ErrorBox error={error} onRetry={reload} />}
      {!data ? (
        <Loading />
      ) : (
        <DataTable
          rows={rows}
          onOpen={(p) => setSel(p.id)}
          empty="Niciun produs în această selecție."
          columns={[
            {
              key: 'n',
              label: 'Produs',
              render: (p) => (
                <span className="ach-cell-main">
                  <button type="button" className="ach-link" onClick={() => setSel(p.id)}>
                    {p.name}
                  </button>
                  <small>
                    {[
                      p.code,
                      p.categoryName,
                      p.weightG && fmt(p.weightG, 2) + ' g/buc',
                      p.commercialRef ? 'din politica comercială' : p.variantOf ? 'variantă' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
              ),
            },
            {
              key: 's',
              label: 'Furnizori',
              render: (p) => (
                <span className="ach-cell-main">
                  {p.supplierCount || '—'}
                  {p.preferredSupplier && <small>preferat: {p.preferredSupplier}</small>}
                </span>
              ),
            },
            {
              key: 'u',
              label: 'Cel mai bun / UM',
              num: true,
              render: (p) => (p.bestEurUnit != null ? fmt(p.bestEurUnit) + ' €/' + unitLabel(p.unit) : '—'),
            },
            {
              key: 'k',
              label: '€ / kg',
              num: true,
              render: (p) =>
                p.bestEurKg != null && p.unit !== 'kg'
                  ? fmt(p.bestEurKg)
                  : p.unit === 'kg' && p.bestEurKg != null
                    ? fmt(p.bestEurKg)
                    : '—',
            },
          ]}
        />
      )}
      {form && (
        <ProductForm
          product={form}
          onClose={() => setForm(null)}
          onSaved={(id) => {
            setForm(null);
            setSel(id);
          }}
        />
      )}
    </section>
  );
}

function ProductRecord({ id, onBack }) {
  let { boot, open: openRecord, refreshBoot } = useAch(),
    can = boot.me.can,
    [data, reload, error] = useAchLoad('product/' + id),
    [form, setForm] = React.useState(null),
    [price, setPrice] = React.useState(null),
    [rfq, setRfq] = React.useState(null);
  if (error)
    return (
      <>
        <BackLink onClick={onBack}>Materiale & produse</BackLink>
        <ErrorBox error={error} onRetry={reload} />
      </>
    );
  if (!data) return <Loading />;
  let p = data.product,
    cat = data.category,
    active = data.prices
      .filter((x) => x.status === 'activ')
      .sort((a, b) => (a.normEurUnit ?? Infinity) - (b.normEurUnit ?? Infinity)),
    best = active.find((x) => !x.expired),
    proposals = data.prices.filter((x) => x.status === 'propus'),
    cm = data.commercial,
    attrs = Object.entries(p.attrs || {});
  return (
    <div className="ach-record">
      <BackLink onClick={onBack}>Materiale & produse</BackLink>
      <RecordHeader
        icon={PackageIcon}
        tone="teal"
        objectLabel={'Material / produs · ' + (cat?.name || '')}
        title={p.name}
        subtitle={[
          p.code,
          p.codWinmentor && 'WinMentor ' + p.codWinmentor,
          p.codComercial && 'cod comercial ' + p.codComercial,
        ]
          .filter(Boolean)
          .join(' · ')}
        badges={
          <>
            {!p.active && <Badge>inactiv</Badge>}
            {p.demo && <Badge tone="amber">date demonstrative</Badge>}
            {(cm || data.policy) && <Badge tone="violet">legat de politica comercială</Badge>}
            {p.commercialRef && (
              <Badge tone="blue" title="Creat automat din politica comercială; se actualizează singur">
                preluat automat
              </Badge>
            )}
            {best?.policyAbove && <Badge tone="red">peste politica comercială</Badge>}
          </>
        }
        actions={[
          can.edit &&
            p.active && {
              key: 'order',
              label: 'Comandă',
              icon: ClipboardCheckIcon,
              variant: 'brand',
              onClick: () => openRecord('new-order', { productId: p.id, supplierId: best?.supplierId }),
            },
          can.edit && {
            key: 'price',
            label: 'Preț nou',
            icon: CoinsIcon,
            onClick: () => setPrice({ productId: p.id }),
          },
          can.edit && { key: 'edit', label: 'Editează', icon: PencilIcon, onClick: () => setForm(p) },
          // 2.20.1: varianta particulară (culoare, cod) a unui element general din politică: aceeași legătură.
          can.edit && {
            key: 'variant',
            label: 'Variantă',
            icon: CopyIcon,
            onClick: () =>
              setForm({
                ...Object.fromEntries(
                  Object.entries(p).filter(
                    ([k]) =>
                      ![
                        'id',
                        'code',
                        'codWinmentor',
                        'events',
                        'createdAt',
                        'updatedAt',
                        'commercialRef',
                        'commercialName',
                        'categoryName',
                        'demo',
                      ].includes(k),
                  ),
                ),
                name: p.name + ' – ',
                notes: '',
                variantOf: p.id,
              }),
          },
          can.edit && {
            key: 'delete',
            label: 'Șterge / dezactivează',
            icon: XIcon,
            onClick: async () => {
              if (!confirm('Ștergi „' + p.name + '”? Dacă apare în comenzi, va fi doar dezactivat.')) return;
              let r = await act(
                () => achApi('product/delete', { id: p.id }),
                (r) => (r.deactivated ? 'Produsul a fost dezactivat.' : 'Produsul a fost șters.'),
              );
              r && (refreshBoot(), r.deleted ? onBack() : reload());
            },
          },
        ].filter(Boolean)}
        fields={[
          {
            label: 'Unitate',
            value: unitLabel(p.unit) + (p.weightG ? ' · ' + fmt(p.weightG, 2) + ' g/buc' : ''),
          },
          {
            label: 'Ambalare',
            value: p.packQty
              ? fmt(p.packQty, 3) + ' ' + unitLabel(p.unit) + ' / ' + (p.packName || 'ambalaj')
              : '—',
          },
          { label: 'Pe palet', value: p.palletQty ? fmt(p.palletQty, 3) : '—' },
          { label: 'Cantitate minimă', value: p.moq ? fmt(p.moq, 3) : '—' },
          { label: 'Cel mai bun preț', value: best ? best.display + ' · ' + best.supplierName : '—' },
          { label: '€ / ' + unitLabel(p.unit), value: best ? fmt(best.normEurUnit) : '—' },
        ]}
      />
      <RecordLayout
        mainLabel="Prețuri"
        asideLabel="Asociate"
        main={
          <>
            <PolicyCard
              p={p}
              policy={data.policy}
              suggest={data.policySuggest}
              best={best}
              canEdit={can.edit}
              onChanged={reload}
              onRfq={(kind) => setRfq(kind)}
            />
            {cm && <CommercialCard cm={cm} unit={p.unit} />}
            <RecordSection
              id="ach-prod-prices"
              title="Comparator de prețuri"
              count={active.length}
              actions={
                can.edit && (
                  <button
                    type="button"
                    className="rec-btn neutral"
                    onClick={() => setPrice({ productId: p.id })}
                  >
                    <PlusIcon size={14} /> Preț
                  </button>
                )
              }
            >
              <DataTable
                className="ach-cmp-table"
                rows={active}
                empty="Niciun preț activ. Adaugă prețul ofertat de un furnizor."
                onOpen={can.edit ? (x) => setPrice(x) : undefined}
                columns={[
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
                          {[
                            x.supplierCode && 'cod ' + x.supplierCode,
                            x.moq && 'MOQ ' + fmt(x.moq, 3),
                            x.leadDays && x.leadDays + ' zile',
                            x.transportIncl && 'transport inclus',
                            x.validTo && 'până la ' + dateRo(x.validTo),
                            x.tiers?.length && x.tiers.length + ' trepte de cantitate',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </small>
                      </span>
                    ),
                  },
                  {
                    key: 'b',
                    label: '',
                    render: (x) => (
                      <span className="ach-status-badges">
                        {x === best && <Badge tone="green">cel mai bun</Badge>}
                        <PolicyTag above={x.policyAbove} diffPct={x.policyDiffPct} short />
                        {x.preferred && <Badge tone="blue">preferat</Badge>}
                        {x.expired && <Badge tone="red">expirat</Badge>}
                      </span>
                    ),
                  },
                  { key: 'd', label: 'Preț ofertat', num: true, render: (x) => x.display },
                  {
                    key: 'u',
                    label: '€ / ' + unitLabel(p.unit),
                    num: true,
                    render: (x) => <b>{fmt(x.normEurUnit)}</b>,
                  },
                  {
                    key: 'pct',
                    label: '% față de cel mai bun',
                    num: true,
                    render: (x) => {
                      // Față de cel mai bun preț valabil (în EUR / unitatea produsului): 0% pentru el, +x% pentru celelalte.
                      if (!best?.normEurUnit || x.normEurUnit == null) return '—';
                      let pct =
                        x === best ? 0 : ((x.normEurUnit - best.normEurUnit) / best.normEurUnit) * 100;
                      return (
                        <span className={pct > 0.05 ? 'ach-up' : pct < -0.05 ? 'ach-down' : undefined}>
                          {Math.abs(pct) < 0.05 ? '0%' : (pct > 0 ? '+' : '−') + fmt(Math.abs(pct), 1) + '%'}
                        </span>
                      );
                    },
                  },
                  { key: 'k', label: '€ / kg', num: true, render: (x) => fmt(x.normEurKg) },
                ]}
              />
              {proposals.length > 0 && (
                <div className="ach-proposals">
                  {proposals.map((x) => (
                    <Proposal key={x.id} x={x} unit={p.unit} canDecide={can.edit} onDone={reload} />
                  ))}
                </div>
              )}
            </RecordSection>
            <RecordSection id="ach-prod-history" title="Evoluția prețului" count={data.history.length}>
              <PriceChart history={data.history} unit={p.unit} />
            </RecordSection>
            <RecordSection
              id="ach-prod-orders"
              title="Comenzi"
              count={data.orders.length}
              defaultOpen={data.orders.length > 0}
            >
              <DataTable
                rows={data.orders}
                rowKey={(r) => r.orderId}
                onOpen={(r) => openRecord('order', r.orderId)}
                empty="Produsul nu a fost comandat încă."
                columns={[
                  {
                    key: 'n',
                    label: 'Comanda',
                    render: (r) => (
                      <span className="ach-cell-main">
                        <button
                          type="button"
                          className="ach-link"
                          onClick={() => openRecord('order', r.orderId)}
                        >
                          {r.number}
                        </button>
                        <small>
                          {r.supplierName} · {dateRo(r.createdAt)}
                        </small>
                      </span>
                    ),
                  },
                  { key: 's', label: 'Stare', render: (r) => <StatusBadge status={r.status} /> },
                  {
                    key: 'q',
                    label: 'Cantitate',
                    num: true,
                    render: (r) => fmt(r.qty, 3) + ' ' + unitLabel(r.unit),
                  },
                  {
                    key: 'p',
                    label: 'Preț',
                    num: true,
                    render: (r) => fmt(r.dispPrice) + ' ' + r.currency + '/' + r.dispPer,
                  },
                ]}
              />
            </RecordSection>
            <RecordSection id="ach-prod-details" title="Specificații" defaultOpen={attrs.length > 0}>
              <FieldGrid>
                {(cat?.fields || []).map((f) => (
                  <FieldItem key={f.key} label={f.label + (f.unit ? ' (' + f.unit + ')' : '')}>
                    {p.attrs?.[f.key] != null
                      ? f.type === 'number'
                        ? fmt(p.attrs[f.key], 4)
                        : p.attrs[f.key]
                      : '—'}
                  </FieldItem>
                ))}
                <FieldItem label="Note" wide>
                  {p.notes || '—'}
                </FieldItem>
              </FieldGrid>
            </RecordSection>
          </>
        }
        aside={
          <>
            {data.oldPrices.length > 0 && (
              <RelatedCard
                icon={CoinsIcon}
                tone="slate"
                title="Prețuri vechi și propuneri închise"
                count={data.oldPrices.length}
              >
                <ul className="ach-mini-list">
                  {data.oldPrices.slice(0, 10).map((x) => (
                    <li key={x.id}>
                      <div>
                        <b>
                          {x.supplierName}{' '}
                          <Badge>
                            {{ arhivat: 'arhivat', respins: 'respins', aplicat: 'aplicat' }[x.status]}
                          </Badge>
                        </b>
                        <small>
                          {x.display}
                          {x.decisionNote ? ' · ' + x.decisionNote : ''}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
              </RelatedCard>
            )}
            <Files
              entity="product"
              entityId={p.id}
              files={data.files}
              canEdit={can.edit}
              onChanged={reload}
            />
            <RelatedCard icon={ActivityIcon} tone="slate" title="Istoric" count={data.events.length}>
              <Timeline
                limit={6}
                items={data.events.map((e, i) => ({
                  id: i,
                  title: e.message,
                  meta: dateTimeRo(e.at),
                  sub: e.actor,
                }))}
              />
            </RelatedCard>
          </>
        }
      />
      {form && (
        <ProductForm
          product={form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
            refreshBoot();
          }}
        />
      )}
      <RfqDialog
        open={!!rfq}
        onClose={() => setRfq(null)}
        kind={rfq || 'oferta'}
        products={[{ id: p.id, name: p.name }]}
        preselect={rfq === 'discount' && best ? [best.supplierId] : []}
        related={[...new Set(data.prices.map((x) => x.supplierId))]}
        onDone={reload}
      />
      {price && (
        <PriceDialog
          initial={price}
          onClose={() => setPrice(null)}
          onSaved={() => {
            setPrice(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

/** Costul nostru de fabricație lângă prețurile furnizorilor (costurile exacte le văd doar administratorii). */
function CommercialCard({ cm, unit }) {
  let u = unitLabel(unit);
  return (
    <section className="ach-commercial">
      <div className="ach-commercial-head">
        <FactoryIcon size={16} />
        <div>
          <b>{cm.name || 'Produs din politica comercială'}</b>
          <small>
            {cm.ok
              ? (cm.purchased ? 'în politica comercială: cumpărat' : 'în politica comercială: fabricat') +
                (cm.edition ? ' · ' + cm.edition : '')
              : cm.error}
          </small>
        </div>
      </div>
      {cm.ok && !cm.restricted && (
        <div className="ach-commercial-grid">
          <div>
            <small>Cost propriu de fabricație</small>
            <b>{cm.manufacturing != null ? fmt(cm.manufacturing) + ' lei/' + u : '—'}</b>
            {cm.parts && (
              <small>
                materie primă {fmt(cm.parts.material)} · producție {fmt(cm.parts.processing)} · ambalare{' '}
                {fmt(cm.parts.packaging)}
              </small>
            )}
          </div>
          <div>
            <small>Preț de fabrică (cu profitul din formulă)</small>
            <b>{cm.factory != null ? fmt(cm.factory) + ' lei/' + u : '—'}</b>
          </div>
          {cm.purchase != null && (
            <div>
              <small>Cost de achiziție activ în politică</small>
              <b>{fmt(cm.purchase) + ' lei/' + u}</b>
            </div>
          )}
        </div>
      )}
      {cm.ok && cm.restricted && (
        <p className="ach-fine">Comparația cu costul nostru de fabricație o vede doar administratorul.</p>
      )}
      {cm.error && cm.ok && !cm.restricted && <p className="ach-warn">{cm.error}</p>}
      {cm.ok && cm.prices?.length > 0 && (
        <ul className="ach-commercial-prices">
          {cm.prices.map((x) => (
            <li key={x.priceId}>
              <span>{x.supplierName}</span>
              <span>{x.display}</span>
              <b>
                {fmt(x.ron)} lei/{u}
              </b>
              {typeof x.vsManufacturing === 'number' && (
                <span className={x.vsManufacturing > 0 ? 'up' : 'down'}>
                  {(x.vsManufacturing > 0 ? '+' : '') + fmt(x.vsManufacturing, 1) + '% față de costul nostru'}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="ach-fine">
        Politica de vânzare nu se schimbă automat. Administratorul decide în „Costuri de achiziție” dacă trece
        produsul pe „cumpărat” și poate prelua prețul furnizorului ca ofertă de achiziție.
      </p>
    </section>
  );
}

function Proposal({ x, unit, canDecide, onDone }) {
  let [note, setNote] = React.useState(''),
    pct = x.baseEurUnit ? ((x.normEurUnit - x.baseEurUnit) / x.baseEurUnit) * 100 : null;
  async function decide(decision) {
    (await act(
      () => achApi('price/decide', { id: x.id, decision, note }),
      decision === 'aproba' ? 'Prețul propus a fost acceptat.' : 'Propunerea a fost respinsă.',
    )) && onDone();
  }
  return (
    <div className="ach-proposal">
      <div>
        <b>
          Propunere {x.supplierName}: {x.display}
        </b>
        <small>
          {x.baseDisplay ? 'acum ' + x.baseDisplay + ' · ' : ''}
          {pct != null ? (pct > 0 ? '+' : '') + fmt(pct, 1) + '% · ' : ''}valabil din {dateRo(x.validFrom)}
          {x.notes ? ' · „' + x.notes + '”' : ''}
        </small>
        <PolicyTag above={x.policyAbove} diffPct={x.policyDiffPct} />
      </div>
      {canDecide && (
        <div className="ach-proposal-actions">
          <Input
            placeholder="Notă (obligatorie la respingere)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="Notă pentru furnizor"
          />
          <button type="button" className="rec-btn brand" onClick={() => decide('aproba')}>
            Acceptă
          </button>
          <button type="button" className="rec-btn neutral" onClick={() => decide('respinge')}>
            Respinge
          </button>
        </div>
      )}
    </div>
  );
}

export function ProductForm({ product, onClose, onSaved }) {
  let { boot, refreshBoot } = useAch(),
    [v, setV] = React.useState({
      name: '',
      code: '',
      categoryId: boot.categories[0]?.id || '',
      unit: '',
      weightG: '',
      packName: '',
      packQty: '',
      palletQty: '',
      moq: '',
      codComercial: '',
      codWinmentor: '',
      commercialProductId: '',
      policyRef: '',
      notes: '',
      active: true,
      ...Object.fromEntries(
        Object.entries(product).map(([k, x]) => [
          k,
          ['weightG', 'packQty', 'palletQty', 'moq'].includes(k) ? numInput(x) : (x ?? ''),
        ]),
      ),
      attrs: Object.fromEntries(
        Object.entries(product.attrs && !Array.isArray(product.attrs) ? product.attrs : {}).map(([k, x]) => [
          k,
          typeof x === 'number' ? numInput(x) : x,
        ]),
      ),
    }),
    [busy, setBusy] = React.useState(false),
    [cq, setCq] = React.useState(''),
    [cp, setCp] = React.useState(null),
    cat = boot.categories.find((c) => c.id === v.categoryId),
    unit = v.unit || cat?.unit || 'buc',
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  React.useEffect(() => {
    if (!boot.me.platformAdmin && !boot.me.can.edit) return;
    let t = setTimeout(
      () =>
        achApi('commercial/products?q=' + encodeURIComponent(cq)).then(
          (r) => setCp(r.products),
          () => setCp([]),
        ),
      250,
    );
    return () => clearTimeout(t);
  }, [cq]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    let n = (k) => parseNum(v[k]),
      r = await act(
        () =>
          achApi('product/save', {
            ...v,
            unit,
            weightG: n('weightG'),
            packQty: n('packQty'),
            palletQty: n('palletQty'),
            moq: n('moq'),
            commercialProductId: v.commercialProductId || null,
            policyRef: v.policyRef || null,
          }),
        'Produsul a fost salvat.',
      );
    setBusy(false);
    r && (refreshBoot(), onSaved(r.id));
  }
  return (
    <Modal
      title={product.id ? 'Editează produsul' : product.variantOf ? 'Variantă nouă' : 'Produs nou'}
      description={
        product.variantOf
          ? 'Aceeași legătură cu politica comercială ca elementul general; completați culoarea, codul și denumirea variantei.'
          : 'Aceleași unități ca în politica comercială. Prețurile se adaugă din fișa produsului.'
      }
      onClose={onClose}
      wide
    >
      <form className="ach-dialog-form" onSubmit={submit}>
        <div className="ach-form-grid">
          <Field label="Denumire">
            <Input required data-kind="product" value={v.name} onChange={set('name')} />
          </Field>
          <Field label="Categorie">
            <select
              className="native-choice"
              value={v.categoryId}
              onChange={(e) => setV((x) => ({ ...x, categoryId: e.target.value, unit: '' }))}
              aria-label="Categorie"
            >
              {boot.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Cod intern">
            <Input value={v.code} onChange={set('code')} />
          </Field>
          <Field label="Unitate de măsură">
            <select className="native-choice" value={unit} onChange={set('unit')} aria-label="Unitate">
              {Object.entries(boot.units).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Greutate pe bucată (g)" hint="Pentru prețuri pe kg sau „materie primă + manoperă”">
            <Input inputMode="decimal" value={v.weightG} onChange={set('weightG')} disabled={unit === 'kg'} />
          </Field>
          <Field label="Ambalaj (denumire)">
            <Input value={v.packName} placeholder="ex. sac 25 kg, octabină" onChange={set('packName')} />
          </Field>
          <Field label={'Cantitate pe ambalaj (' + unitLabel(unit) + ')'}>
            <Input
              inputMode="decimal"
              data-kind={qtyKind(unit)}
              value={v.packQty}
              onChange={set('packQty')}
            />
          </Field>
          <Field label={'Cantitate pe palet (' + unitLabel(unit) + ')'}>
            <Input
              inputMode="decimal"
              data-kind={qtyKind(unit)}
              value={v.palletQty}
              onChange={set('palletQty')}
            />
          </Field>
          <Field label={'Cantitate minimă (' + unitLabel(unit) + ')'}>
            <Input inputMode="decimal" data-kind={qtyKind(unit)} value={v.moq} onChange={set('moq')} />
          </Field>
          <Field label="Cod WinMentor">
            <Input value={v.codWinmentor} onChange={set('codWinmentor')} />
          </Field>
          <Field label="Cod în politica comercială">
            <Input value={v.codComercial} onChange={set('codComercial')} />
          </Field>
        </div>
        {cat?.fields?.length > 0 && (
          <fieldset className="ach-fieldset">
            <legend>Specificații · {cat.name}</legend>
            <div className="ach-form-grid">
              {cat.fields.map((f) => (
                <Field key={f.key} label={f.label + (f.unit ? ' (' + f.unit + ')' : '')}>
                  {f.type === 'select' ? (
                    <select
                      className="native-choice"
                      value={v.attrs[f.key] ?? ''}
                      aria-label={f.label}
                      onChange={(e) =>
                        setV((x) => ({ ...x, attrs: { ...x.attrs, [f.key]: e.target.value } }))
                      }
                    >
                      <option value="">—</option>
                      {f.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      inputMode={f.type === 'number' ? 'decimal' : undefined}
                      value={v.attrs[f.key] ?? ''}
                      onChange={(e) =>
                        setV((x) => ({ ...x, attrs: { ...x.attrs, [f.key]: e.target.value } }))
                      }
                    />
                  )}
                </Field>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset className="ach-fieldset">
          <legend>Legătura cu politica comercială</legend>
          <Field
            label="Preț în politica comercială"
            hint={
              product.policyRef && !boot.me.platformAdmin
                ? 'Legătura existentă o schimbă sau o scoate doar administratorul.'
                : 'Prețul de achiziție se compară cu acesta. Orice preț mai mare îl aprobă doar administratorul.'
            }
          >
            <PolicySelect
              value={v.policyRef}
              disabled={!!product.policyRef && !boot.me.platformAdmin}
              onChange={(x) => setV((y) => ({ ...y, policyRef: x }))}
            />
          </Field>
          <p className="ach-fine">
            Pentru produsele pe care le fabricăm de obicei: lângă prețul furnizorului apare costul nostru de
            fabricație, iar prețul poate fi preluat în „Costuri de achiziție”.
          </p>
          <div className="ach-form-grid two">
            <Field label="Caută produsul">
              <Input value={cq} placeholder="nume sau cod" onChange={(e) => setCq(e.target.value)} />
            </Field>
            <Field label="Produs legat">
              <select
                className="native-choice"
                value={v.commercialProductId || ''}
                onChange={set('commercialProductId')}
                aria-label="Produs din politica comercială"
              >
                <option value="">Fără legătură</option>
                {v.commercialProductId && !cp?.some((x) => x.id === v.commercialProductId) && (
                  <option value={v.commercialProductId}>produsul legat acum</option>
                )}
                {(cp || []).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} · {x.familyName}
                    {x.purchased ? ' (cumpărat)' : ''}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </fieldset>
        <Field label="Note">
          <Textarea rows={2} value={v.notes} onChange={set('notes')} />
        </Field>
        <CheckboxField checked={v.active !== false} onChange={(x) => setV((y) => ({ ...y, active: x }))}>
          Produs activ
        </CheckboxField>
        <div className="ach-dialog-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit" disabled={busy}>
            Salvează
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Prețul unui furnizor pentru un produs: kg / buc / „materie primă + manoperă”, trepte de cantitate, valabilitate. */
export function PriceDialog({ initial, onClose, onSaved }) {
  let { boot } = useAch(),
    [v, setV] = React.useState(() => ({
      supplierId: '',
      productId: '',
      mode: '',
      currency: '',
      perQty: 1,
      price: '',
      priceKg: '',
      priceConv: '',
      moq: '',
      leadDays: '',
      validFrom: today(),
      validTo: '',
      transportIncl: false,
      deliveryTerms: '',
      supplierCode: '',
      notes: '',
      preferred: false,
      ...Object.fromEntries(
        Object.entries(initial).map(([k, x]) => [
          k,
          ['price', 'priceKg', 'priceConv', 'moq'].includes(k) ? numInput(x) : (x ?? ''),
        ]),
      ),
      tiers: (initial.tiers || []).map((t) => ({ min: numInput(t.min, 3), price: numInput(t.price) })),
    })),
    [busy, setBusy] = React.useState(false),
    p = boot.products.find((x) => x.id === v.productId),
    s = boot.suppliers.find((x) => x.id === v.supplierId),
    cat = p && boot.categories.find((c) => c.id === p.categoryId),
    mode = v.mode || cat?.priceMode || 'buc',
    cur = v.currency || s?.currency || 'EUR',
    u = unitLabel(p?.unit),
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  React.useEffect(() => {
    !initial.id &&
      cat &&
      setV((x) => ({ ...x, perQty: x.perQty === 1 && cat.pricePer ? cat.pricePer : x.perQty }));
  }, [cat?.id]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    let n = (k) => parseNum(v[k]),
      r = await act(
        () =>
          achApi('price/save', {
            ...v,
            mode,
            currency: cur,
            perQty: +v.perQty || 1,
            price: n('price'),
            priceKg: n('priceKg'),
            priceConv: n('priceConv'),
            moq: n('moq'),
            leadDays: n('leadDays'),
            validTo: v.validTo || null,
            tiers: v.tiers
              .map((t) => ({ min: parseNum(t.min), price: parseNum(t.price) }))
              .filter((t) => t.min > 0 && t.price > 0),
          }),
        'Prețul a fost salvat.',
      );
    setBusy(false);
    r && onSaved(r.id);
  }
  return (
    <Modal
      title={initial.id ? 'Actualizează prețul' : 'Preț de furnizor'}
      description="Prețul exact cum l-a dat furnizorul; comparația se face automat în EUR / unitate și EUR / kg."
      onClose={onClose}
      wide
    >
      <form className="ach-dialog-form" onSubmit={submit}>
        <div className="ach-form-grid">
          <Field label="Furnizor">
            <select
              className="native-choice"
              required
              value={v.supplierId}
              disabled={!!initial.id}
              onChange={set('supplierId')}
              aria-label="Furnizor"
            >
              <option value="">Alege…</option>
              {boot.suppliers
                .filter((x) => x.active || x.id === v.supplierId)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Produs">
            <select
              className="native-choice"
              required
              value={v.productId}
              disabled={!!initial.id}
              onChange={set('productId')}
              aria-label="Produs"
            >
              <option value="">Alege…</option>
              {boot.products
                .filter((x) => x.active || x.id === v.productId)
                .sort((a, b) => a.name.localeCompare(b.name, 'ro'))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Mod de preț">
            <select className="native-choice" value={mode} onChange={set('mode')} aria-label="Mod de preț">
              <option value="buc">Pe {u || 'unitate'}</option>
              <option value="kg">Pe kg</option>
              {p?.unit !== 'kg' && <option value="kg_buc">Materie primă / kg + manoperă / 1.000 {u}</option>}
            </select>
          </Field>
          <Field label="Moneda">
            <select className="native-choice" value={cur} onChange={set('currency')} aria-label="Moneda">
              {boot.currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          {mode === 'kg_buc' ? (
            <>
              <Field label={'Materie primă (' + cur + '/kg)'}>
                <Input inputMode="decimal" required value={v.priceKg} onChange={set('priceKg')} />
              </Field>
              <Field label={'Manoperă (' + cur + '/1.000 ' + u + ')'}>
                <Input inputMode="decimal" required value={v.priceConv} onChange={set('priceConv')} />
              </Field>
            </>
          ) : (
            <>
              <Field label={'Preț (' + cur + ')'}>
                <Input inputMode="decimal" required value={v.price} onChange={set('price')} />
              </Field>
              <Field label="Pentru">
                <select
                  className="native-choice"
                  value={v.perQty}
                  onChange={set('perQty')}
                  aria-label="Cantitatea prețului"
                >
                  <option value={1}>1 {mode === 'kg' ? 'kg' : u}</option>
                  <option value={1000}>{mode === 'kg' ? '1 t' : '1.000 ' + u}</option>
                </select>
              </Field>
            </>
          )}
          <Field label="Valabil de la">
            <Input type="date" value={v.validFrom} onChange={set('validFrom')} />
          </Field>
          <Field label="Valabil până la">
            <Input type="date" value={v.validTo} onChange={set('validTo')} />
          </Field>
          <Field label={'Cantitate minimă (' + (u || 'UM') + ')'}>
            <Input inputMode="decimal" data-kind={qtyKind(p?.unit)} value={v.moq} onChange={set('moq')} />
          </Field>
          <Field label="Termen de livrare (zile)">
            <Input inputMode="numeric" value={v.leadDays} onChange={set('leadDays')} />
          </Field>
          <Field label="Cod la furnizor">
            <Input value={v.supplierCode} onChange={set('supplierCode')} />
          </Field>
          <Field label="Condiții de livrare">
            <Input value={v.deliveryTerms} onChange={set('deliveryTerms')} />
          </Field>
        </div>
        {mode !== 'kg_buc' && (
          <fieldset className="ach-fieldset">
            <legend>Trepte de cantitate (opțional)</legend>
            {v.tiers.map((t, i) => (
              <div key={i} className="ach-tier">
                <Field label={'De la (' + (u || 'UM') + ')'}>
                  <Input
                    inputMode="decimal"
                    data-kind={qtyKind(p?.unit)}
                    value={t.min}
                    onChange={(e) =>
                      setV((x) => ({
                        ...x,
                        tiers: x.tiers.map((y, j) => (j === i ? { ...y, min: e.target.value } : y)),
                      }))
                    }
                  />
                </Field>
                <Field label={'Preț (' + cur + ')'}>
                  <Input
                    inputMode="decimal"
                    value={t.price}
                    onChange={(e) =>
                      setV((x) => ({
                        ...x,
                        tiers: x.tiers.map((y, j) => (j === i ? { ...y, price: e.target.value } : y)),
                      }))
                    }
                  />
                </Field>
                <button
                  type="button"
                  className="rec-btn neutral icon"
                  aria-label="Șterge treapta"
                  onClick={() => setV((x) => ({ ...x, tiers: x.tiers.filter((_, j) => j !== i) }))}
                >
                  <XIcon size={13} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="rec-btn neutral"
              onClick={() => setV((x) => ({ ...x, tiers: [...x.tiers, { min: '', price: '' }] }))}
            >
              <PlusIcon size={13} /> Treaptă
            </button>
          </fieldset>
        )}
        <div className="ach-checks">
          <CheckboxField
            checked={!!v.transportIncl}
            onChange={(x) => setV((y) => ({ ...y, transportIncl: x }))}
          >
            Transport inclus
          </CheckboxField>
          <CheckboxField checked={!!v.preferred} onChange={(x) => setV((y) => ({ ...y, preferred: x }))}>
            Furnizor preferat pentru acest produs
          </CheckboxField>
        </div>
        <Field label="Note">
          <Textarea rows={2} value={v.notes || ''} onChange={set('notes')} />
        </Field>
        <div className="ach-dialog-actions">
          {initial.id && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () =>
                confirm('Arhivezi acest preț?') &&
                (await act(() => achApi('price/delete', { id: initial.id }), 'Prețul a fost arhivat.')) &&
                onSaved()
              }
            >
              Arhivează
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit" disabled={busy}>
            Salvează prețul
          </Button>
        </div>
      </form>
    </Modal>
  );
}

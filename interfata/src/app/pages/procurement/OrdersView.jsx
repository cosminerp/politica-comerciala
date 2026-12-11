import * as React from 'react';
import { toast } from 'sonner';
import { Input } from '../../components/ui/form-controls';
import { CheckboxField } from '../../components/ui/form-controls';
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
  CheckIcon,
  ClipboardCheckIcon,
  CopyIcon,
  DownloadIcon,
  FileTextIcon,
  PaperclipIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SendIcon,
  TriangleAlertIcon,
  TruckIcon,
  UploadIcon,
  XIcon,
} from '../../icons';
import { useFocus, useSubnav } from '../../lib/focus';
import {
  BackLink,
  DataTable,
  ErrorBox,
  Loading,
  OrderPath,
  StatusBadge,
  achApi,
  act,
  dateRo,
  dateTimeRo,
  fmt,
  money,
  unitLabel,
  useAch,
  useAchLoad,
} from './ach-common';
import { OrderEditor } from './OrderEditor';
import { ConfirmDialog, ReasonDialog, ReceiptDialog, SendDialog } from './order-dialogs';
import { BatBlock } from './bat';
import { PolicyLineHint } from './policy';
import { TRANSPORT, packCount, packsTotal, weekdayDate } from '../../../lib/packs';
import { FILE_ACCEPT, sizeText, uploadFile } from '../../../lib/upload';

// Comenzile la furnizori: lista (vederi cu număr, căutare, furnizor), fișa comenzii și editorul ciornei.

export var ORDER_VIEWS = [
  ['deschise', 'Deschise'],
  ['aprobare', 'De aprobat'],
  ['de_trimis', 'De trimis'],
  ['neconfirmate', 'Neconfirmate'],
  ['in_livrare', 'În livrare'],
  ['intarziate', 'Întârziate'],
  ['modificari', 'Cu modificări'],
  ['bat', 'BAT / grafică'],
  ['politica', 'Peste politică'],
  ['ciorne', 'Ciorne'],
  ['finalizate', 'Finalizate'],
  ['anulate', 'Anulate'],
  ['toate', 'Toate'],
];

export function OrdersView() {
  let { go } = useAch(),
    [mode, setMode] = React.useState({ kind: 'list' }),
    [view, setView] = React.useState('deschise'),
    [supplierId, setSupplierId] = React.useState(''),
    [q, setQ] = React.useState(''),
    [range, setRange] = React.useState({ from: '', to: '' });
  useSubnav('ach-orders', view);
  useFocus('ach-orders', (t) => {
    t.view && (setView(t.view), setMode({ kind: 'list' }));
    t.id && setMode({ kind: 'record', id: t.id });
    t.newOrder && setMode({ kind: 'new', initial: t.newOrder });
  });
  if (mode.kind === 'new' || mode.kind === 'edit')
    return (
      <OrderEditor
        initial={mode.initial}
        onCancel={() =>
          setMode(mode.kind === 'edit' ? { kind: 'record', id: mode.initial.order.id } : { kind: 'list' })
        }
        onSaved={(id) => setMode({ kind: 'record', id })}
      />
    );
  if (mode.kind === 'record')
    return (
      <OrderRecord
        key={mode.id}
        id={mode.id}
        onBack={() => setMode({ kind: 'list' })}
        onOpen={(id) => setMode({ kind: 'record', id })}
        onEdit={(data) => setMode({ kind: 'edit', initial: data })}
      />
    );
  return (
    <OrderList
      view={view}
      setView={setView}
      supplierId={supplierId}
      setSupplierId={setSupplierId}
      q={q}
      setQ={setQ}
      range={range}
      setRange={setRange}
      onOpen={(id) => setMode({ kind: 'record', id })}
      go={go}
    />
  );
}

function OrderList({ view, setView, supplierId, setSupplierId, q, setQ, range, setRange, onOpen }) {
  // Căutarea se face pe server (toate produsele comenzii și referința clientului), după o scurtă pauză la scriere.
  let { boot } = useAch(),
    [sq, setSq] = React.useState(() => q.trim()),
    base = 'orders?view=' + view + (supplierId ? '&supplierId=' + encodeURIComponent(supplierId) : ''),
    path =
      base +
      (sq ? '&q=' + encodeURIComponent(sq) : '') +
      (range.from ? '&from=' + range.from : '') +
      (range.to ? '&to=' + range.to : ''),
    [data, , error, ,] = useAchLoad(path),
    last = React.useRef(null);
  React.useEffect(() => {
    let t = setTimeout(() => setSq(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  // La o căutare nouă în aceeași vedere rămâne lista anterioară până sosește rezultatul (fără clipire).
  data && (last.current = { base, data });
  let shown = data || (last.current?.base === base ? last.current.data : null),
    rows = shown?.orders || [],
    setDate = (k) => (e) => setRange((r) => ({ ...r, [k]: e.target.value }));
  return (
    <section className="panel ach-list">
      <ListHeader
        icon={ClipboardCheckIcon}
        tone="orange"
        title={'Comenzi · ' + ORDER_VIEWS.find((v) => v[0] === view)[1].toLowerCase()}
        count={shown ? rows.length : null}
        unit={['comandă', 'comenzi']}
        sort="data creării"
      >
        <Input
          className="rec-search"
          placeholder="Caută număr, furnizor, produs, client…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută comenzi"
        />
        <select
          className="native-choice"
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          aria-label="Furnizor"
        >
          <option value="">Toți furnizorii</option>
          {boot.suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span className="ach-date-range" title="Data creării comenzii">
          <Input
            type="date"
            value={range.from}
            max={range.to || undefined}
            onChange={setDate('from')}
            aria-label="Creată de la"
          />
          <span aria-hidden="true">–</span>
          <Input
            type="date"
            value={range.to}
            min={range.from || undefined}
            onChange={setDate('to')}
            aria-label="Creată până la"
          />
          {(range.from || range.to) && (
            <button
              type="button"
              className="rec-btn neutral icon"
              aria-label="Șterge intervalul de date"
              onClick={() => setRange({ from: '', to: '' })}
            >
              <XIcon size={13} />
            </button>
          )}
        </span>
      </ListHeader>
      <select
        className="native-choice ach-views-select"
        value={view}
        onChange={(e) => setView(e.target.value)}
        aria-label="Vederea listei"
      >
        {ORDER_VIEWS.map(([k, label]) => (
          <option key={k} value={k}>
            {label}
            {shown ? ' (' + shown.counts[k] + ')' : ''}
          </option>
        ))}
      </select>
      <div className="ach-views" role="tablist" aria-label="Vederi">
        {ORDER_VIEWS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}>
            {label}
            {shown && (
              <small
                className={
                  ['aprobare', 'intarziate', 'modificari'].includes(k) && shown.counts[k] ? 'hot' : ''
                }
              >
                {shown.counts[k]}
              </small>
            )}
          </button>
        ))}
      </div>
      {error && <ErrorBox error={error} />}
      {!shown ? (
        <Loading />
      ) : (
        <DataTable
          className="ach-orders-table"
          rows={rows}
          onOpen={(r) => onOpen(r.id)}
          empty={
            sq || range.from || range.to
              ? 'Nicio comandă nu corespunde căutării în această vedere.'
              : 'Nicio comandă în această vedere.'
          }
          columns={[
            {
              key: 'number',
              label: 'Comanda',
              render: (o) => (
                <span className="ach-cell-main">
                  <button type="button" className="ach-link" onClick={() => onOpen(o.id)}>
                    {o.number}
                  </button>
                  <small>
                    {o.firstProduct
                      ? o.firstProduct + (o.lineCount > 1 ? ' + încă ' + (o.lineCount - 1) : '')
                      : '—'}
                  </small>
                </span>
              ),
            },
            { key: 'supplier', label: 'Furnizor', render: (o) => o.supplierName },
            {
              key: 'status',
              label: 'Stare',
              render: (o) => (
                <span className="ach-cell-main">
                  <StatusBadge status={o.status} order={o} />
                  {o.policyAbove > 0 && <small className="ach-pol-flag">peste politică</small>}
                </span>
              ),
            },
            {
              key: 'due',
              label: 'Livrare',
              render: (o) => (
                <span className={o.late ? 'ach-late' : undefined}>
                  {dateRo(o.due)}
                  {o.receivedPct > 0 && o.receivedPct < 100 && <small>{o.receivedPct}% primit</small>}
                </span>
              ),
            },
            { key: 'value', label: 'Valoare', num: true, render: (o) => money(o.totalNet, o.currency) },
          ]}
        />
      )}
    </section>
  );
}

function OrderRecord({ id, onBack, onOpen, onEdit }) {
  let { boot, open: openRecord, refreshBoot } = useAch(),
    can = boot.me.can,
    [data, reload, error] = useAchLoad('order/' + id),
    [dialog, setDialog] = React.useState(null),
    [comment, setComment] = React.useState(''),
    [visible, setVisible] = React.useState(false);
  if (error)
    return (
      <>
        <BackLink onClick={onBack}>Comenzi</BackLink>
        <ErrorBox error={error} onRetry={reload} />
      </>
    );
  if (!data) return <Loading />;
  let o = data.order,
    s = o.status,
    done = async () => (await reload(), refreshBoot()),
    run = (action, body = {}, ok) =>
      act(() => achApi('order/' + o.id + '/' + action, body), ok).then((r) => (r && done(), r)),
    pdf = 'api/ach/order/' + o.id + '/pdf',
    lineVals = data.lines.map((l) => ({
      ...l,
      qtyChanged: l.confQty != null && Math.abs(l.confQty - l.qty) > 1e-9,
      priceChanged:
        l.confPrice != null && Math.abs(l.confPrice - l.unitPrice) > Math.max(1e-6, l.unitPrice * 1e-6),
    })),
    neverSubmitted = s === 'ciorna' && !o.submittedAt,
    missingArt = data.lines
      .filter((l) => l.bat?.required && l.bat.status === 'lipsa')
      .map((l) => l.description),
    above = o.policyAbove || [],
    adminOnly = above.length > 0 && !boot.me.platformAdmin,
    // Comanda deja trimisă, în reaprobare: marfa poate sosi între timp, recepția rămâne posibilă.
    reapprovalSent = s === 'asteapta_aprobare' && o.reapproval && !!o.sentAt,
    canReceive = ['confirmata', 'receptie_partiala', 'trimisa'].includes(s) || reapprovalSent,
    actions = [];
  // Acțiunile, în ordinea importanței pentru starea curentă (prima e cea principală).
  if (['ciorna', 'respinsa'].includes(s) && can.edit)
    actions.push(
      {
        key: 'submit',
        label: 'Trimite la aprobare',
        icon: SendIcon,
        variant: 'brand',
        onClick: () => run('submit', {}, 'Comanda a fost trimisă la aprobare.'),
      },
      { key: 'edit', label: 'Editează', icon: PencilIcon, onClick: () => onEdit(data) },
    );
  if (s === 'asteapta_aprobare' && can.approve)
    actions.push(
      {
        key: 'approve',
        label: o.reapproval ? 'Aprobă modificările' : 'Aprobă',
        icon: CheckIcon,
        variant: 'brand',
        disabled: adminOnly,
        title: adminOnly ? 'Prețul depășește politica comercială: aprobă doar administratorul' : undefined,
        onClick: () => setDialog('approve'),
      },
      { key: 'reject', label: 'Respinge', icon: XIcon, onClick: () => setDialog('reject') },
    );
  if (s === 'asteapta_aprobare' && can.edit && !o.reapproval)
    actions.push({
      key: 'recall',
      label: 'Retrage din aprobare',
      icon: RotateCcwIcon,
      onClick: () => run('recall', {}, 'Comanda a revenit în ciornă.'),
    });
  if (s === 'aprobata' && can.edit)
    actions.push({
      key: 'send',
      label: 'Trimite la furnizor',
      icon: SendIcon,
      variant: 'brand',
      onClick: () => setDialog('send'),
    });
  if (o.hasChanges && ['confirmata', 'trimisa', 'receptie_partiala'].includes(s) && can.edit)
    actions.push({
      key: 'accept',
      label: 'Preia modificările furnizorului',
      icon: CheckIcon,
      variant: 'brand',
      onClick: () =>
        run('accept-changes', {}, (r) =>
          r.reapproval
            ? 'Valoarea a crescut: comanda merge din nou la aprobare.'
            : 'Modificările au fost preluate.',
        ),
    });
  if (s === 'trimisa' && can.edit)
    actions.push({
      key: 'confirm',
      label: 'Înregistrează confirmarea',
      icon: ClipboardCheckIcon,
      variant: o.hasChanges ? undefined : 'brand',
      onClick: () => setDialog('confirm'),
    });
  if (canReceive && can.edit)
    actions.push({
      key: 'receipt',
      label: 'Recepție',
      icon: TruckIcon,
      variant: s === 'trimisa' || o.hasChanges || reapprovalSent ? undefined : 'brand',
      onClick: () => setDialog('receipt'),
    });
  if (s === 'receptionata' && can.edit)
    actions.push({
      key: 'close',
      label: 'Închide comanda',
      icon: CheckIcon,
      variant: 'brand',
      onClick: () => run('close', {}, 'Comanda a fost închisă.'),
    });
  if (s === 'confirmata' && can.edit)
    actions.push({
      key: 'reconfirm',
      label: 'Modifică confirmarea',
      icon: ClipboardCheckIcon,
      onClick: () => setDialog('confirm'),
    });
  if (['trimisa', 'confirmata', 'receptie_partiala'].includes(s) && can.edit)
    actions.push(
      {
        key: 'resend',
        label: 'Retrimite / copiază linkul',
        icon: SendIcon,
        onClick: () => setDialog('send'),
      },
      { key: 'closediff', label: 'Închide cu diferențe', icon: CheckIcon, onClick: () => setDialog('close') },
    );
  actions.push(
    { key: 'pdf', label: 'Vezi PDF', icon: FileTextIcon, onClick: () => window.open(pdf, '_blank') },
    { key: 'dl', label: 'Descarcă PDF', icon: DownloadIcon, href: pdf + '?download=1' },
  );
  can.edit &&
    actions.push({
      key: 'dup',
      label: 'Duplică',
      icon: CopyIcon,
      onClick: async () => {
        let r = await act(
          () => achApi('order/' + o.id + '/duplicate', {}),
          (r) => 'Ciorna ' + r.number + ' a fost creată.',
        );
        r && (refreshBoot(), onOpen(r.id));
      },
    });
  ['ciorna', 'asteapta_aprobare', 'respinsa', 'aprobata', 'trimisa', 'confirmata'].includes(s) &&
    can.act &&
    actions.push({
      key: 'cancel',
      label: 'Anulează comanda',
      icon: XIcon,
      onClick: () => setDialog('cancel'),
    });
  neverSubmitted &&
    can.edit &&
    actions.push({
      key: 'delete',
      label: 'Șterge ciorna',
      icon: XIcon,
      onClick: async () => {
        if (!confirm('Ștergi definitiv ciorna ' + o.number + '?')) return;
        (await act(() => achApi('order/' + o.id + '/delete', {}), 'Ciorna a fost ștearsă.')) &&
          (refreshBoot(), onBack());
      },
    });
  let receivedPct = (() => {
      let q = data.lines.reduce((a, l) => a + l.qty, 0),
        r = data.lines.reduce((a, l) => a + Math.min(l.qty, l.receivedQty || 0), 0);
      return q > 0 ? Math.round((r / q) * 100) : 0;
    })(),
    events = data.events.map((e, i) => ({
      id: i,
      title: e.message,
      meta: dateTimeRo(e.at),
      sub: e.actor + (e.visible ? ' · vizibil furnizorului' : ''),
      tone:
        {
          aprobare: 'green',
          respingere: 'brand',
          confirmare: 'green',
          trimitere: 'blue',
          receptie: 'violet',
          comentariu: 'amber',
          anulare: 'brand',
        }[e.action] || 'neutral',
      icon: { trimitere: SendIcon, receptie: TruckIcon, fisier: PaperclipIcon, comentariu: ActivityIcon }[
        e.action
      ],
    }));
  return (
    <div className="ach-record">
      <BackLink onClick={onBack}>Comenzi</BackLink>
      <RecordHeader
        icon={ClipboardCheckIcon}
        tone="orange"
        objectLabel="Comandă la furnizor"
        title={o.number}
        subtitle={data.supplier.name + ' · creată ' + dateRo(o.createdAt) + ' de ' + data.people.createdBy}
        badges={
          <StatusBadge
            status={s}
            order={{
              ...o,
              late:
                o.status !== 'anulata' &&
                ['trimisa', 'confirmata', 'receptie_partiala'].includes(s) &&
                (o.confirmedDate || o.requestedDate) &&
                (o.confirmedDate || o.requestedDate) < new Date().toISOString().slice(0, 10),
            }}
          />
        }
        actions={actions}
        visibleActions={3}
        fields={[
          {
            label: 'Furnizor',
            value: (
              <button
                type="button"
                className="ach-link"
                onClick={() => openRecord('supplier', data.supplier.id)}
              >
                {data.supplier.name}
              </button>
            ),
          },
          { label: 'Valoare fără TVA', value: money(o.totalNet, o.currency) },
          {
            label: 'Total',
            value: o.vatRate
              ? money(o.totalGross, o.currency)
              : money(o.totalNet, o.currency) +
                ' (' +
                (o.vatRegime === 'UE' ? 'taxare inversă' : 'TVA în vamă') +
                ')',
          },
          { label: 'Descărcare la noi', value: dateRo(o.requestedDate) },
          { label: 'Livrare confirmată', value: dateRo(o.confirmedDate) },
          { label: 'Recepționat', value: receivedPct + '%' },
        ]}
      />
      <OrderPath order={o} />
      {s === 'respinsa' && o.rejectReason && (
        <p className="ach-alert red">
          <TriangleAlertIcon size={15} /> Respinsă: {o.rejectReason}
        </p>
      )}
      {o.reapproval && (
        <p className="ach-alert amber">
          <TriangleAlertIcon size={15} />{' '}
          {o.totalNet > o.approvedTotal + 0.005
            ? 'Furnizorul a modificat comanda și valoarea a crescut de la ' +
              money(o.approvedTotal, o.currency) +
              ' la ' +
              money(o.totalNet, o.currency) +
              '. '
            : 'Furnizorul a mărit cantitatea sau prețul pe o poziție (totalul nu a crescut). '}
          {can.approve ? 'Aprobă sau respinge modificările.' : 'Așteaptă decizia aprobatorului.'}
        </p>
      )}
      {above.length > 0 && ['ciorna', 'respinsa', 'asteapta_aprobare'].includes(s) && (
        <p className="ach-alert red" data-policy-alert>
          <TriangleAlertIcon size={15} /> Peste politica comercială la: {above.join(', ')}.{' '}
          {boot.me.platformAdmin
            ? 'Doar tu poți aproba comanda.'
            : 'Comanda o aprobă doar administratorul. Cere un discount furnizorului sau o ofertă de la alt furnizor.'}
        </p>
      )}
      {missingArt.length > 0 && ['ciorna', 'respinsa', 'asteapta_aprobare', 'aprobata'].includes(s) && (
        <p className="ach-alert amber">
          <TriangleAlertIcon size={15} /> Fără grafică (bun de tipar): {missingArt.join(', ')}. Comanda nu se
          poate trimite furnizorului până nu încarci fișierele pe aceste poziții.
        </p>
      )}
      {o.hasChanges && !o.reapproval && !['anulata', 'inchisa'].includes(s) && (
        <p className="ach-alert amber">
          <TriangleAlertIcon size={15} /> Furnizorul a confirmat cu modificări (marcate în tabel).{' '}
          {o.rejectReason && s !== 'respinsa' ? 'Ultima decizie: ' + o.rejectReason + '. ' : ''}
          {can.edit && 'Preia modificările sau discută cu furnizorul.'}
        </p>
      )}
      <RecordLayout
        mainLabel="Comanda"
        asideLabel="Activitate"
        asideCount={data.events.length}
        main={
          <>
            <RecordSection id="ach-order-lines" title="Produse" count={data.lines.length}>
              <table className="ach-table ach-lines-table">
                <thead>
                  <tr>
                    <th>Produs</th>
                    <th className="num">Cantitate</th>
                    <th className="num">Preț</th>
                    <th className="num">Valoare</th>
                  </tr>
                </thead>
                <tbody>
                  {lineVals.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <span className="ach-cell-main">
                          <button
                            type="button"
                            className="ach-link"
                            onClick={() => openRecord('product', l.productId)}
                          >
                            {l.description}
                          </button>
                          <small>
                            {[
                              l.supplierCode && 'cod furnizor ' + l.supplierCode,
                              l.productCode,
                              l.clientRef && 'pentru ' + l.clientRef,
                              l.requestedDate && 'livrare ' + dateRo(l.requestedDate),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                          {l.cheaper && (
                            <small className="ach-tip">
                              Mai ieftin la {l.cheaper.supplierName}: {l.cheaper.display} (−
                              {fmt(l.cheaper.savingPct, 1)}%)
                            </small>
                          )}
                          {s !== 'anulata' && <PolicyLineHint policy={l.policy} unit={l.unit} />}
                          {l.ourCost && (
                            <small className={'ach-cost ' + (l.ourCost.pct < 0 ? 'cheaper' : 'dearer')}>
                              Costul nostru de fabricație: {fmt(l.ourCost.manufacturing)} {o.currency}/
                              {l.dispPer} · furnizorul{' '}
                              {(l.ourCost.pct > 0 ? '+' : '') + fmt(l.ourCost.pct, 1)}% față de costul nostru
                            </small>
                          )}
                          {l.bat && (
                            <BatBlock
                              order={o}
                              line={l}
                              canEdit={can.edit}
                              canAct={can.act}
                              onChanged={done}
                            />
                          )}
                        </span>
                      </td>
                      <td className="num">
                        {l.packs > 0 ? (
                          <>
                            {packCount(l.packs, l.packName, (v) => fmt(v, 0))}
                            <small>
                              {fmt(l.qty, 3)} {unitLabel(l.unit)}
                            </small>
                          </>
                        ) : (
                          <>
                            {fmt(l.qty, 3)} {unitLabel(l.unit)}
                          </>
                        )}
                        {l.confNote && <small className="ach-changed">furnizor: {l.confNote}</small>}
                        {l.qtyChanged && (
                          <small className="ach-changed">
                            confirmat{' '}
                            {l.packQty > 0 && Number.isInteger(+(l.confQty / l.packQty).toFixed(6))
                              ? packCount(l.confQty / l.packQty, l.packName, (v) => fmt(v, 0))
                              : fmt(l.confQty, 3)}
                          </small>
                        )}
                        {l.receivedQty > 0 && <small>primit {fmt(l.receivedQty, 3)}</small>}
                      </td>
                      <td className="num">
                        {fmt(l.dispPrice)} / {l.dispPer}
                        {l.priceChanged && (
                          <small className="ach-changed">
                            confirmat {fmt((l.confPrice * l.dispPrice) / (l.unitPrice || 1))}
                          </small>
                        )}
                      </td>
                      <td className="num">
                        <b>{money(l.total, o.currency)}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3}>
                      Total fără TVA
                      {o.vatRate ? ' · TVA ' + fmt(o.vatRate, 2) + '% ' + money(o.totalVat, o.currency) : ''}
                    </td>
                    <td className="num">
                      <b>{money(o.totalNet, o.currency)}</b>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </RecordSection>
            {(data.receipts.length > 0 || canReceive) && (
              <RecordSection
                id="ach-order-receipts"
                title="Recepții"
                count={data.receipts.length}
                actions={
                  can.edit &&
                  (canReceive || s === 'receptionata') && (
                    <button type="button" className="rec-btn neutral" onClick={() => setDialog('receipt')}>
                      <PlusIcon size={14} /> Recepție
                    </button>
                  )
                }
              >
                {data.receipts.length ? (
                  <ul className="ach-receipts">
                    {data.receipts.map((r) => (
                      <li key={r.id}>
                        <div>
                          <b>
                            {{ aviz: 'Aviz', factura: 'Factură', cmr: 'CMR', altul: 'Document' }[r.docType]}{' '}
                            {r.docNumber || ''}
                          </b>
                          <small>
                            primit {dateRo(r.receivedAt)} · {r.receivedByName}
                            {r.notes ? ' · ' + r.notes : ''}
                          </small>
                          <ul>
                            {r.lines.map((x, i) => {
                              let l = data.lines.find((y) => y.id === x.orderLineId);
                              return (
                                <li key={i} className={x.conform ? undefined : 'bad'}>
                                  {l?.description}: {fmt(x.qty, 3)} {unitLabel(l?.unit)}
                                  {x.lot ? ' · lot ' + x.lot : ''}
                                  {x.invoicePrice != null && l
                                    ? ' · facturat ' +
                                      fmt(x.invoicePrice * (l.dispPrice / (l.unitPrice || 1))) +
                                      '/' +
                                      l.dispPer
                                    : ''}
                                  {!x.conform && ' · neconform' + (x.note ? ': ' + x.note : '')}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                        {can.edit && s !== 'inchisa' && (
                          <button
                            type="button"
                            className="rec-btn neutral icon"
                            aria-label="Șterge recepția"
                            onClick={async () =>
                              confirm('Ștergi recepția ' + (r.docNumber || '') + '?') &&
                              (await act(
                                () => achApi('receipt/delete', { orderId: o.id, id: r.id }),
                                'Recepția a fost ștearsă.',
                              )) &&
                              done()
                            }
                          >
                            <XIcon size={14} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">Nicio recepție încă.</p>
                )}
              </RecordSection>
            )}
            <RecordSection id="ach-order-details" title="Detalii">
              <FieldGrid>
                <FieldItem label="Moneda">
                  {o.currency}
                  {o.currency !== 'RON' && <small>curs {fmt(o.fxRate)} lei la salvare</small>}
                </FieldItem>
                <FieldItem label="Regim TVA">
                  {
                    {
                      RO: 'România (TVA ' + fmt(o.vatRate, 2) + '%)',
                      UE: 'UE · taxare inversă',
                      NONUE: 'Import · TVA în vamă',
                    }[o.vatRegime]
                  }
                </FieldItem>
                <FieldItem label="Transport">{TRANSPORT[o.transport || 'furnizor']}</FieldItem>
                <FieldItem label="Încărcare la furnizor">{weekdayDate(o.loadingDate)}</FieldItem>
                <FieldItem label="Descărcare la noi">{weekdayDate(o.requestedDate)}</FieldItem>
                <FieldItem label="Program de descărcare">{o.unloadWindow || '—'}</FieldItem>
                {packsTotal(data.lines) && (
                  <FieldItem label="Total ambalaje">{packsTotal(data.lines, (v) => fmt(v, 0))}</FieldItem>
                )}
                <FieldItem label="Termen de plată">
                  {o.paymentDays != null ? o.paymentDays + ' zile' : '—'}
                </FieldItem>
                <FieldItem label="Condiții de livrare">{o.deliveryTerms || '—'}</FieldItem>
                <FieldItem label="Adresa de livrare" wide>
                  {o.deliveryPoint ? o.deliveryPoint.split('\n').join(' · ') : '—'}
                </FieldItem>
                <FieldItem label="E-mail pentru comandă">
                  {o.contactEmail || data.supplier.email || '—'}
                </FieldItem>
                <FieldItem label="Trimisă">
                  {o.sentAt ? dateTimeRo(o.sentAt) + ' · ' + (o.sentTo || '') : '—'}
                </FieldItem>
                <FieldItem label="Aprobată">
                  {o.approvedAt ? dateTimeRo(o.approvedAt) + ' · ' + (data.people.approvedBy || '') : '—'}
                </FieldItem>
                <FieldItem label="Confirmată de furnizor">
                  {o.confirmedAt
                    ? dateTimeRo(o.confirmedAt) + (o.confirmedByName ? ' · ' + o.confirmedByName : '')
                    : '—'}
                </FieldItem>
                {o.supplierNote && (
                  <FieldItem label="Nota furnizorului" wide>
                    {o.supplierNote}
                  </FieldItem>
                )}
                <FieldItem label="Observații pentru furnizor" wide>
                  {o.notesSupplier || '—'}
                </FieldItem>
                <FieldItem label="Note interne" wide>
                  {o.notesInternal || '—'}
                </FieldItem>
              </FieldGrid>
              {data.link && (
                <div className="ach-link-row">
                  <small>Linkul furnizorului:</small>
                  <button
                    type="button"
                    className="ach-link"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(data.link);
                        toast.success('Linkul a fost copiat.');
                      } catch {
                        window.prompt('Linkul comenzii', data.link);
                      }
                    }}
                  >
                    <CopyIcon size={13} /> Copiază linkul de confirmare
                  </button>
                </div>
              )}
            </RecordSection>
          </>
        }
        aside={
          <>
            <Files
              entity="order"
              entityId={o.id}
              files={data.files.filter((f) => !f.lineId || !data.lines.some((l) => l.id === f.lineId))}
              canEdit={can.edit}
              onChanged={reload}
              supplierOption
            />
            <RelatedCard icon={ActivityIcon} tone="slate" title="Activitate" count={data.events.length}>
              {can.act && (
                <form
                  className="ach-comment"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!comment.trim()) return;
                    (await run(
                      'comment',
                      { message: comment, visible },
                      visible ? 'Mesajul a fost trimis furnizorului.' : 'Nota a fost salvată.',
                    )) && (setComment(''), setVisible(false));
                  }}
                >
                  <textarea
                    rows={2}
                    value={comment}
                    placeholder="Notă sau mesaj…"
                    aria-label="Notă sau mesaj"
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <div>
                    <CheckboxField checked={visible} onChange={setVisible}>
                      Vizibil furnizorului
                    </CheckboxField>
                    <button className="rec-btn neutral" disabled={!comment.trim()}>
                      Adaugă
                    </button>
                  </div>
                </form>
              )}
              <Timeline items={events} limit={8} />
            </RelatedCard>
          </>
        }
      />
      <ReasonDialog
        open={dialog === 'reject'}
        onClose={() => setDialog(null)}
        title={o.reapproval ? 'Respinge modificările furnizorului' : 'Respinge comanda'}
        description={
          o.reapproval
            ? 'Comanda revine la valorile aprobate și rămâne la furnizor.'
            : 'Comanda revine la cel care a creat-o, cu motivul tău.'
        }
        label="Motivul respingerii"
        confirm="Respinge"
        tone="danger"
        onSubmit={(reason) => run('reject', { reason }, 'Comanda a fost respinsă.')}
      />
      <ReasonDialog
        open={dialog === 'approve'}
        onClose={() => setDialog(null)}
        title={o.reapproval ? 'Aprobă modificările furnizorului' : 'Aprobă comanda ' + o.number}
        description={
          'Valoare: ' +
          money(o.totalNet, o.currency) +
          ' fără TVA · ' +
          data.supplier.name +
          (above.length ? ' · peste politica comercială la: ' + above.join(', ') : '')
        }
        label="Notă (opțional)"
        required={false}
        confirm="Aprobă"
        onSubmit={(note) => run('approve', { note }, 'Comanda a fost aprobată.')}
      />
      <ReasonDialog
        open={dialog === 'cancel'}
        onClose={() => setDialog(null)}
        title={'Anulează comanda ' + o.number}
        description={
          o.sentAt
            ? 'Furnizorul vede anularea și motivul în portal și pe link.'
            : 'Comanda rămâne în istoric, marcată „Anulată”.'
        }
        label="Motivul anulării"
        confirm="Anulează comanda"
        tone="danger"
        onSubmit={(reason) => run('cancel', { reason }, 'Comanda a fost anulată.')}
      />
      <ReasonDialog
        open={dialog === 'close'}
        onClose={() => setDialog(null)}
        title="Închide comanda cu diferențe"
        description="Pentru livrările incomplete pe care nu le mai așteptăm. Diferențele rămân în rapoarte."
        label="Explicație (opțional)"
        required={false}
        confirm="Închide comanda"
        onSubmit={(note) => run('close', { note }, 'Comanda a fost închisă.')}
      />
      {dialog === 'send' && <SendDialog open onClose={() => setDialog(null)} data={data} onDone={done} />}
      {dialog === 'confirm' && (
        <ConfirmDialog open onClose={() => setDialog(null)} data={data} onDone={done} />
      )}
      {dialog === 'receipt' && (
        <ReceiptDialog open onClose={() => setDialog(null)} data={data} onDone={done} />
      )}
    </div>
  );
}

/** Fișierele unei înregistrări: listă, încărcare (opțional vizibil furnizorului), ștergere. */
export function Files({ entity, entityId, files, canEdit, onChanged, supplierOption }) {
  let [busy, setBusy] = React.useState(false),
    [visible, setVisible] = React.useState(true),
    input = React.useRef(null);
  async function upload(e) {
    let f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true);
    try {
      await uploadFile(f, { entity, entityId, visible: supplierOption && visible }, (b) =>
        achApi('file/upload', b),
      );
      toast.success('Fișierul „' + f.name + '” a fost încărcat.');
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <RelatedCard
      icon={PaperclipIcon}
      tone="teal"
      title="Fișiere"
      count={files.length}
      empty="Niciun fișier."
      actions={
        canEdit && (
          <button
            type="button"
            className="rec-btn neutral"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <UploadIcon size={14} /> {busy ? 'Se încarcă…' : 'Încarcă'}
          </button>
        )
      }
    >
      <input ref={input} type="file" hidden onChange={upload} accept={FILE_ACCEPT} />
      {canEdit && supplierOption && (
        <CheckboxField checked={visible} onChange={setVisible}>
          Fișierele noi sunt vizibile furnizorului
        </CheckboxField>
      )}
      {files.length > 0 && (
        <ul className="ach-files">
          {files.map((f) => (
            <li key={f.id}>
              <a href={'api/ach/file/' + f.id} target="_blank" rel="noreferrer">
                {f.name}
              </a>
              <small>
                {f.uploader} · {dateRo(f.createdAt)} · {sizeText(f.size)}
                {supplierOption ? (f.visible ? ' · vizibil furnizorului' : ' · intern') : ''}
              </small>
              {canEdit && (
                <button
                  type="button"
                  className="rec-btn neutral icon"
                  aria-label={'Șterge ' + f.name}
                  onClick={async () =>
                    confirm('Ștergi fișierul „' + f.name + '”?') &&
                    (await act(() => achApi('file/delete', { id: f.id }), 'Fișierul a fost șters.')) &&
                    onChanged()
                  }
                >
                  <XIcon size={13} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </RelatedCard>
  );
}

export { Badge };

import * as React from 'react';
import { toast } from 'sonner';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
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
  ContactIcon,
  CopyIcon,
  KeyRoundIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  TruckIcon,
  UsersIcon,
  XIcon,
} from '../../icons';
import { useFocus } from '../../lib/focus';
import {
  BackLink,
  DataTable,
  ErrorBox,
  Loading,
  StatusBadge,
  SyncNote,
  achApi,
  act,
  dateRo,
  dateTimeRo,
  fmt,
  money,
  parseNum,
  useAch,
  useAchLoad,
} from './ach-common';
import { Files } from './OrdersView';
import { PriceDialog } from './ProductsView';

// Furnizorii: lista (căutare, categorii, performanță) și fișa furnizorului (date, contacte, prețuri, comenzi,
// conturile din portal, fișiere, istoric).

var VAT = { RO: 'România', UE: 'UE (taxare inversă)', NONUE: 'Import (non-UE)' };

export function SuppliersView() {
  let { boot } = useAch(),
    [sel, setSel] = React.useState(null),
    [form, setForm] = React.useState(null),
    [q, setQ] = React.useState(''),
    [cat, setCat] = React.useState(''),
    [active, setActive] = React.useState('1'),
    [data, reload, error] = useAchLoad(
      sel ? null : 'suppliers?active=' + active + (cat ? '&categoryId=' + cat : ''),
    ),
    rows = (data?.suppliers || []).filter(
      (s) =>
        !q ||
        (s.name + ' ' + (s.cui || '') + ' ' + (s.city || '') + ' ' + (s.tags || ''))
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
  useFocus('ach-suppliers', (t) => t.id && setSel(t.id));
  if (sel) return <SupplierRecord key={sel} id={sel} onBack={() => setSel(null)} />;
  return (
    <section className="panel ach-list">
      <ListHeader
        icon={TruckIcon}
        tone="blue"
        title="Furnizori"
        count={data ? rows.length : null}
        unit={['furnizor', 'furnizori']}
        sort="nume"
        actions={
          boot.me.can.edit && (
            <button type="button" className="rec-btn brand" onClick={() => setForm({})}>
              <PlusIcon size={14} /> Furnizor nou
            </button>
          )
        }
      >
        <Input
          className="rec-search"
          placeholder="Caută nume, CUI, localitate, etichete…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută furnizori"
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
        <select
          className="native-choice"
          value={active}
          onChange={(e) => setActive(e.target.value)}
          aria-label="Stare"
        >
          <option value="1">Activi</option>
          <option value="0">Inactivi</option>
          <option value="all">Toți</option>
        </select>
      </ListHeader>
      <SyncNote />
      {error && <ErrorBox error={error} onRetry={reload} />}
      {!data ? (
        <Loading />
      ) : (
        <DataTable
          rows={rows}
          onOpen={(s) => setSel(s.id)}
          empty="Niciun furnizor. Adaugă primul furnizor sau încarcă datele demonstrative din Setări."
          columns={[
            {
              key: 'name',
              label: 'Furnizor',
              render: (s) => (
                <span className="ach-cell-main">
                  <button type="button" className="ach-link" onClick={() => setSel(s.id)}>
                    {s.name}
                  </button>
                  <small>
                    {[
                      s.city,
                      s.country !== 'România' && s.country,
                      s.categories.slice(0, 3).join(', '),
                      s.commercialRef && 'din politica comercială',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
              ),
            },
            {
              key: 'prices',
              label: 'Prețuri · comenzi',
              render: (s) => (
                <span className="ach-cell-main">
                  {s.priceCount} prețuri
                  <small>
                    {s.openOrders
                      ? s.openOrders + (s.openOrders === 1 ? ' comandă deschisă' : ' comenzi deschise')
                      : 'nicio comandă deschisă'}
                    {s.portalUsers ? ' · portal' : ''}
                  </small>
                </span>
              ),
            },
            {
              key: 'perf',
              label: 'Livrări la timp',
              render: (s) =>
                s.perf?.onTimePct != null ? (
                  <span className="ach-cell-main">
                    {s.perf.onTimePct}%
                    <small>
                      {s.perf.deliveries} livrări
                      {s.perf.avgDelay ? ' · întârziere medie ' + fmt(s.perf.avgDelay, 1) + ' zile' : ''}
                    </small>
                  </span>
                ) : (
                  '—'
                ),
            },
            {
              key: 'value',
              label: 'Comandat anul acesta',
              num: true,
              render: (s) => (s.perf?.valueYear ? money(s.perf.valueYear, '€') : '—'),
            },
          ]}
        />
      )}
      {form && (
        <SupplierForm
          supplier={form}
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

function SupplierRecord({ id, onBack }) {
  let { boot, open: openRecord, refreshBoot } = useAch(),
    can = boot.me.can,
    [data, reload, error] = useAchLoad('supplier/' + id),
    [form, setForm] = React.useState(null),
    [contact, setContact] = React.useState(null),
    [account, setAccount] = React.useState(null),
    [price, setPrice] = React.useState(null);
  if (error)
    return (
      <>
        <BackLink onClick={onBack}>Furnizori</BackLink>
        <ErrorBox error={error} onRetry={reload} />
      </>
    );
  if (!data) return <Loading />;
  let s = data.supplier,
    p = data.perf,
    done = async () => (await reload(), refreshBoot());
  return (
    <div className="ach-record">
      <BackLink onClick={onBack}>Furnizori</BackLink>
      <RecordHeader
        icon={TruckIcon}
        tone="blue"
        objectLabel="Furnizor"
        title={s.name}
        subtitle={[s.cui && 'CUI ' + s.cui, s.regCom, [s.city, s.country].filter(Boolean).join(', ')]
          .filter(Boolean)
          .join(' · ')}
        badges={
          <>
            {!s.active && <Badge>inactiv</Badge>}
            <Badge tone="blue">{VAT[s.vatRegime]}</Badge>
            {s.demo && <Badge tone="amber">date demonstrative</Badge>}
            {s.commercialRef && (
              <Badge tone="blue" title="Furnizor preluat automat din politica comercială">
                din politica comercială
              </Badge>
            )}
            {data.users.some((u) => u.hasPassword && u.active) && (
              <Badge tone="green">folosește portalul</Badge>
            )}
          </>
        }
        actions={[
          can.edit &&
            s.active && {
              key: 'order',
              label: 'Comandă nouă',
              icon: ClipboardCheckIcon,
              variant: 'brand',
              onClick: () => openRecord('new-order', { supplierId: s.id }),
            },
          can.edit && { key: 'edit', label: 'Editează', icon: PencilIcon, onClick: () => setForm(s) },
          can.edit && {
            key: 'price',
            label: 'Preț nou',
            icon: CoinsIcon,
            onClick: () => setPrice({ supplierId: s.id }),
          },
          can.edit && {
            key: 'portal',
            label: 'Cont în portal',
            icon: KeyRoundIcon,
            onClick: () => setAccount({ supplierId: s.id, email: s.email || '' }),
          },
          can.edit && {
            key: 'delete',
            label: 'Șterge / dezactivează',
            icon: XIcon,
            onClick: async () => {
              if (!confirm('Ștergi furnizorul „' + s.name + '”? Dacă are comenzi, va fi doar dezactivat.'))
                return;
              let r = await act(
                () => achApi('supplier/delete', { id: s.id }),
                (r) =>
                  r.deactivated ? 'Furnizorul a fost dezactivat (are comenzi).' : 'Furnizorul a fost șters.',
              );
              r && (refreshBoot(), r.deleted ? onBack() : reload());
            },
          },
        ].filter(Boolean)}
        fields={[
          { label: 'E-mail comenzi', value: s.email ? <a href={'mailto:' + s.email}>{s.email}</a> : '—' },
          {
            label: 'Telefon',
            value: s.phone ? <a href={'tel:' + s.phone.replace(/\s/g, '')}>{s.phone}</a> : '—',
          },
          {
            label: 'Monedă · plată',
            value: s.currency + (s.paymentDays != null ? ' · ' + s.paymentDays + ' zile' : ''),
          },
          {
            label: 'Livrări la timp',
            value: p?.onTimePct != null ? p.onTimePct + '% din ' + p.deliveries : '—',
          },
          { label: 'Comandat anul acesta', value: p?.valueYear ? money(p.valueYear, '€') : '—' },
          { label: 'Ultima comandă', value: p?.lastOrder ? dateRo(p.lastOrder) : '—' },
        ]}
      />
      <RecordLayout
        mainLabel="Furnizor"
        asideLabel="Asociate"
        main={
          <>
            <RecordSection id="ach-sup-prices" title="Prețuri" count={data.prices.length}>
              <DataTable
                rows={data.prices}
                onOpen={(x) => openRecord('product', x.productId)}
                empty="Niciun preț. Adaugă prețurile ofertate de furnizor."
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
                          {[
                            x.supplierCode && 'cod ' + x.supplierCode,
                            x.validTo && 'valabil până la ' + dateRo(x.validTo),
                            x.moq && 'MOQ ' + fmt(x.moq, 3),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </small>
                      </span>
                    ),
                  },
                  {
                    key: 's',
                    label: 'Stare',
                    render: (x) =>
                      x.status === 'propus' ? (
                        <Badge tone="amber">propus</Badge>
                      ) : x.expired ? (
                        <Badge tone="red">expirat</Badge>
                      ) : x.preferred ? (
                        <Badge tone="green">preferat</Badge>
                      ) : (
                        <Badge>activ</Badge>
                      ),
                  },
                  { key: 'd', label: 'Preț', num: true, render: (x) => x.display },
                  { key: 'n', label: '€ / unitate', num: true, render: (x) => fmt(x.normEurUnit) },
                ]}
              />
            </RecordSection>
            <RecordSection id="ach-sup-orders" title="Comenzi" count={data.orders.length}>
              <DataTable
                rows={data.orders.slice(0, 20)}
                onOpen={(o) => openRecord('order', o.id)}
                empty="Nicio comandă."
                columns={[
                  {
                    key: 'n',
                    label: 'Comanda',
                    render: (o) => (
                      <span className="ach-cell-main">
                        <button type="button" className="ach-link" onClick={() => openRecord('order', o.id)}>
                          {o.number}
                        </button>
                        <small>{dateRo(o.createdAt)}</small>
                      </span>
                    ),
                  },
                  { key: 's', label: 'Stare', render: (o) => <StatusBadge status={o.status} order={o} /> },
                  { key: 'd', label: 'Livrare', render: (o) => dateRo(o.due) },
                  { key: 'v', label: 'Valoare', num: true, render: (o) => money(o.totalNet, o.currency) },
                ]}
              />
            </RecordSection>
            <RecordSection id="ach-sup-details" title="Detalii" defaultOpen={false}>
              <FieldGrid>
                <FieldItem label="Adresă" wide>
                  {[s.address, s.city, s.country].filter(Boolean).join(', ') || '—'}
                </FieldItem>
                <FieldItem label="Regim TVA">{VAT[s.vatRegime]}</FieldItem>
                <FieldItem label="Site">{s.website || '—'}</FieldItem>
                <FieldItem label="Condiții de livrare">{s.deliveryTerms || '—'}</FieldItem>
                <FieldItem label="Termen de livrare">
                  {s.leadDays != null ? s.leadDays + ' zile' : '—'}
                </FieldItem>
                <FieldItem label="Comandă minimă">
                  {s.minOrder != null ? fmt(s.minOrder, 2) + ' ' + s.currency : '—'}
                </FieldItem>
                <FieldItem label="Etichete">{s.tags || '—'}</FieldItem>
                <FieldItem label="Note" wide>
                  {s.notes || '—'}
                </FieldItem>
              </FieldGrid>
            </RecordSection>
          </>
        }
        aside={
          <>
            <RelatedCard
              icon={ContactIcon}
              tone="teal"
              title="Persoane de contact"
              count={data.contacts.length}
              empty="Nicio persoană de contact."
              actions={
                can.edit && (
                  <button type="button" className="rec-btn neutral" onClick={() => setContact({})}>
                    <PlusIcon size={14} /> Adaugă
                  </button>
                )
              }
            >
              <ul className="ach-mini-list">
                {data.contacts.map((c) => (
                  <li key={c.id}>
                    <div>
                      <b>
                        {c.name} {c.getsOrders && <Badge tone="blue">comenzi</Badge>}
                      </b>
                      <small>{[c.role, c.email, c.phone].filter(Boolean).join(' · ')}</small>
                    </div>
                    {can.edit && (
                      <button
                        type="button"
                        className="rec-btn neutral icon"
                        aria-label={'Modifică ' + c.name}
                        onClick={() => setContact(c)}
                      >
                        <PencilIcon size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </RelatedCard>
            <RelatedCard
              icon={UsersIcon}
              tone="violet"
              title="Portalul furnizorului"
              count={data.users.length}
              empty="Niciun cont. Furnizorul poate confirma comenzile și din linkul primit pe e-mail."
              actions={
                can.edit && (
                  <button
                    type="button"
                    className="rec-btn neutral"
                    onClick={() => setAccount({ supplierId: s.id, email: s.email || '' })}
                  >
                    <PlusIcon size={14} /> Cont
                  </button>
                )
              }
            >
              <ul className="ach-mini-list">
                {data.users.map((u) => (
                  <li key={u.id}>
                    <div>
                      <b>
                        {u.name}{' '}
                        {!u.active ? (
                          <Badge>oprit</Badge>
                        ) : u.hasPassword ? (
                          <Badge tone="green">activ</Badge>
                        ) : (
                          <Badge tone="amber">{u.invitePending ? 'invitat' : 'neactivat'}</Badge>
                        )}
                      </b>
                      <small>
                        {u.email}
                        {u.lastLoginAt ? ' · ultima intrare ' + dateRo(u.lastLoginAt) : ''}
                      </small>
                    </div>
                    {can.edit && (
                      <button
                        type="button"
                        className="rec-btn neutral icon"
                        aria-label={'Modifică ' + u.email}
                        onClick={() => setAccount({ ...u, supplierId: s.id })}
                      >
                        <PencilIcon size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </RelatedCard>
            <Files
              entity="supplier"
              entityId={s.id}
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
                  sub: e.actor + (e.visible ? ' · vizibil furnizorului' : ''),
                }))}
              />
            </RelatedCard>
          </>
        }
      />
      {form && (
        <SupplierForm
          supplier={form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            done();
          }}
        />
      )}
      {contact && (
        <ContactForm
          supplierId={s.id}
          contact={contact}
          onClose={() => setContact(null)}
          onSaved={() => {
            setContact(null);
            done();
          }}
        />
      )}
      {account && (
        <AccountForm
          account={account}
          onClose={() => setAccount(null)}
          onSaved={() => {
            setAccount(null);
            reload();
          }}
        />
      )}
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

function Modal({ title, description, onClose, children, wide }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={'ach-dialog' + (wide ? ' wide' : '')}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export { Modal };

export function SupplierForm({ supplier, onClose, onSaved }) {
  let { refreshBoot } = useAch(),
    [v, setV] = React.useState({
      name: '',
      cui: '',
      regCom: '',
      country: 'România',
      vatRegime: 'RO',
      city: '',
      address: '',
      email: '',
      phone: '',
      website: '',
      currency: 'EUR',
      paymentDays: '',
      deliveryTerms: '',
      leadDays: '',
      minOrder: '',
      tags: '',
      notes: '',
      active: true,
      ...Object.fromEntries(Object.entries(supplier).map(([k, x]) => [k, x ?? ''])),
    }),
    [busy, setBusy] = React.useState(false),
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    let r = await act(
      () =>
        achApi('supplier/save', {
          ...v,
          paymentDays: parseNum(v.paymentDays),
          leadDays: parseNum(v.leadDays),
          minOrder: parseNum(v.minOrder),
        }),
      'Furnizorul a fost salvat.',
    );
    setBusy(false);
    r && (refreshBoot(), onSaved(r.id));
  }
  return (
    <Modal title={supplier.id ? 'Editează furnizorul' : 'Furnizor nou'} onClose={onClose} wide>
      <form className="ach-dialog-form" onSubmit={submit}>
        <div className="ach-form-grid">
          <Field label="Denumire">
            <Input required data-kind="company" value={v.name} onChange={set('name')} />
          </Field>
          <Field label="CUI">
            <Input
              data-kind={v.vatRegime === 'UE' ? 'vat' : v.vatRegime === 'NONUE' ? 'code' : 'cui'}
              value={v.cui}
              onChange={set('cui')}
            />
          </Field>
          <Field label="Nr. Reg. Com.">
            <Input
              data-kind={v.vatRegime === 'RO' ? 'regcom' : 'code'}
              value={v.regCom}
              onChange={set('regCom')}
            />
          </Field>
          <Field
            label="Regim TVA"
            hint="Decide TVA-ul de pe comandă: 21% (RO), taxare inversă (UE), în vamă (import)"
          >
            <select
              className="native-choice"
              value={v.vatRegime}
              onChange={set('vatRegime')}
              aria-label="Regim TVA"
            >
              {Object.entries(VAT).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Țara">
            <Input value={v.country} onChange={set('country')} />
          </Field>
          <Field label="Localitate">
            <Input value={v.city} onChange={set('city')} />
          </Field>
          <Field label="E-mail pentru comenzi">
            <Input type="email" value={v.email} onChange={set('email')} />
          </Field>
          <Field label="Telefon">
            <Input value={v.phone} onChange={set('phone')} />
          </Field>
          <Field label="Moneda uzuală">
            <select
              className="native-choice"
              value={v.currency}
              onChange={set('currency')}
              aria-label="Moneda"
            >
              {['EUR', 'RON', 'USD'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Termen de plată (zile)">
            <Input inputMode="numeric" value={v.paymentDays} onChange={set('paymentDays')} />
          </Field>
          <Field label="Condiții de livrare">
            <Input
              value={v.deliveryTerms}
              placeholder="ex. Franco Focșani, DAP"
              onChange={set('deliveryTerms')}
            />
          </Field>
          <Field label="Termen de livrare (zile)">
            <Input inputMode="numeric" value={v.leadDays} onChange={set('leadDays')} />
          </Field>
          <Field label="Comandă minimă (valoare)">
            <Input inputMode="decimal" value={v.minOrder} onChange={set('minOrder')} />
          </Field>
          <Field label="Site">
            <Input value={v.website} onChange={set('website')} />
          </Field>
          <Field label="Etichete (căutare)">
            <Input data-kind="text" value={v.tags} placeholder="ex. granule, LDPE" onChange={set('tags')} />
          </Field>
        </div>
        <Field label="Adresă">
          <Input value={v.address} onChange={set('address')} />
        </Field>
        <Field label="Note">
          <Textarea rows={2} value={v.notes} onChange={set('notes')} />
        </Field>
        <CheckboxField checked={v.active !== false} onChange={(x) => setV((y) => ({ ...y, active: x }))}>
          Furnizor activ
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

function ContactForm({ supplierId, contact, onClose, onSaved }) {
  let [v, setV] = React.useState({
      name: '',
      role: '',
      email: '',
      phone: '',
      getsOrders: false,
      notes: '',
      ...contact,
    }),
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Modal title={contact.id ? 'Persoană de contact' : 'Persoană de contact nouă'} onClose={onClose}>
      <form
        className="ach-dialog-form"
        onSubmit={async (e) => {
          e.preventDefault();
          (await act(() => achApi('contact/save', { ...v, supplierId }), 'Contactul a fost salvat.')) &&
            onSaved();
        }}
      >
        <div className="ach-form-grid two">
          <Field label="Nume">
            <Input required value={v.name} onChange={set('name')} />
          </Field>
          <Field label="Funcția">
            <Input value={v.role || ''} onChange={set('role')} />
          </Field>
          <Field label="E-mail">
            <Input type="email" value={v.email || ''} onChange={set('email')} />
          </Field>
          <Field label="Telefon">
            <Input value={v.phone || ''} onChange={set('phone')} />
          </Field>
        </div>
        <CheckboxField checked={!!v.getsOrders} onChange={(x) => setV((y) => ({ ...y, getsOrders: x }))}>
          Primește comenzile (adresa propusă la trimitere)
        </CheckboxField>
        <div className="ach-dialog-actions">
          {contact.id && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () =>
                confirm('Ștergi contactul?') &&
                (await act(
                  () => achApi('contact/delete', { supplierId, id: contact.id }),
                  'Contactul a fost șters.',
                )) &&
                onSaved()
              }
            >
              Șterge
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit">Salvează</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Contul furnizorului în portal: creare, invitație (e-mail sau link copiat), oprire. */
function AccountForm({ account, onClose, onSaved }) {
  let [v, setV] = React.useState({ name: '', phone: '', active: true, ...account }),
    [link, setLink] = React.useState(''),
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  async function save(invite) {
    let r = await act(() => achApi('suser/save', v), invite ? null : 'Contul a fost salvat.');
    if (!r) return;
    if (!invite) return onSaved();
    let i = await act(() => achApi('suser/invite', { id: r.id, send: true }));
    if (!i) return;
    setV((x) => ({ ...x, id: r.id }));
    if (i.sent) {
      toast.success('Invitația a fost trimisă pe e-mail la ' + v.email + '.');
      onSaved();
    } else {
      setLink(i.link);
      toast.info(
        i.message
          ? 'E-mailul nu a plecat: ' + i.message + ' Copiază linkul de activare.'
          : 'Copiază linkul de activare și trimite-l furnizorului.',
      );
    }
  }
  return (
    <Modal
      title={account.id ? 'Cont în portalul furnizorilor' : 'Cont nou în portalul furnizorilor'}
      description="Furnizorul vede doar comenzile trimise lui, le confirmă, ne trimite documente și propune prețuri."
      onClose={onClose}
    >
      <form
        className="ach-dialog-form"
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
      >
        <div className="ach-form-grid two">
          <Field label="E-mail (utilizator)">
            <Input type="email" required value={v.email} onChange={set('email')} />
          </Field>
          <Field label="Nume">
            <Input value={v.name || ''} onChange={set('name')} />
          </Field>
        </div>
        {account.id && (
          <CheckboxField checked={v.active !== false} onChange={(x) => setV((y) => ({ ...y, active: x }))}>
            Acces activ
          </CheckboxField>
        )}
        {link && (
          <div className="ach-link-box">
            <Input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Linkul de activare" />
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  toast.success('Linkul a fost copiat.');
                } catch {}
              }}
            >
              <CopyIcon size={14} /> Copiază
            </Button>
          </div>
        )}
        <div className="ach-dialog-actions">
          {account.id && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () =>
                confirm('Ștergi contul ' + v.email + '?') &&
                (await act(() => achApi('suser/delete', { id: account.id }), 'Contul a fost șters.')) &&
                onSaved()
              }
            >
              Șterge
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => save(true)}>
            <MailIcon size={14} /> {account.hasPassword ? 'Trimite link de resetare' : 'Salvează și invită'}
          </Button>
          <Button type="submit">Salvează</Button>
        </div>
      </form>
    </Modal>
  );
}

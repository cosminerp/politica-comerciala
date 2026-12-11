import * as React from 'react';
import { toast } from 'sonner';
import '../closures.css';
import './clients.css';
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  ClipboardCheckIcon,
  ContactIcon,
  UsersIcon,
  DownloadIcon,
  FileTextIcon,
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
} from '../../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import {
  CheckboxField,
  Field,
  Input,
  NativeSelect,
  Textarea,
  UnitNumberInput,
  foldSearchText,
} from '../../components/ui/form-controls';
import { apiRequest, familyNames, formatNumber, segmentNames } from '../../lib/format';
import { flexApplyRecipe, flexGeometry, flexMaterialText, flexSpecText } from '../../engine/flex';
import { flexDrawingSvg } from '../../engine/drawing';
import { FlexItemDialog } from '../../components/FlexItemDialog';
import { DrawingDialog } from '../../components/DrawingDialog';
import { PortalAccess, PortalRequests } from './portal-admin';
import { ClientDocsPanel, WorkPointsPanel } from '../docs/contracts';
import { useFocus } from '../../lib/focus';
import {
  Badge,
  FieldGrid,
  FieldItem,
  ListHeader,
  RecordHeader,
  RecordLayout,
  RecordSection,
  RelatedCard,
  useNarrow,
} from '../../components/record/Record';

// Clienții: date de identificare, categoria internă (vizibilă doar colegilor), produsele lor configurate,
// ofertele cu reviziile, comenzile confirmate, ultimele prețuri și evoluția prețurilor.

var emptyClient = (county) => ({
  name: '',
  cui: '',
  county: county || '',
  city: '',
  address: '',
  contactName: '',
  email: '',
  phone: '',
  segment: 'small',
  notes: '',
  active: true,
  deliverySame: true,
  deliveryNotes: '',
});

var fmtDate = (d) => (d ? new Date(d).toLocaleDateString('ro-RO') : '');
var money = (v, retail) => formatNumber(v, retail ? 2 : 4);
export var cuiDigits = (v) => {
  let s = String(v || '')
    .toUpperCase()
    .replace(/[\s.-]+/g, '');
  s.startsWith('RO') && (s = s.slice(2));
  return /^[1-9][0-9]{1,9}$/.test(s) ? s : null;
};
/** Cifra de control a CUI-ului (aceeași regulă ca pe server; verificarea reală se face la ANAF). */
export function cuiValid(d) {
  if (!d) return false;
  let body = d.slice(0, -1).padStart(9, '0'),
    key = '753217532',
    sum = 0;
  for (let i = 0; i < 9; i++) sum += +body[i] * +key[i];
  return ((sum * 10) % 11) % 10 === +d.at(-1);
}
export function addressText(a, counties) {
  if (!a) return '';
  let county = counties.find((x) => x.id === a.county)?.name || '';
  /bucure[sșş]ti/i.test(a.city || '') && (county = '');
  return [a.street, a.city, county && 'jud. ' + county, a.postalCode].filter(Boolean).join(', ');
}

/**
 * Formularul clientului (creare / modificare). CUI-ul se verifică în registrul ANAF, iar denumirea și sediul
 * social se preiau de acolo; fără verificare clientul nu se poate salva (excepție: persoana fizică).
 * Adaosurile speciale sunt doar pentru administrator.
 */
export function ClientForm({ open, client, counties, isAdmin, onClose, onSaved }) {
  let [c, setC] = React.useState(emptyClient()),
    [busy, setBusy] = React.useState(false),
    [check, setCheck] = React.useState(null),
    [checking, setChecking] = React.useState(false),
    [hqEdit, setHqEdit] = React.useState(false),
    set = (k) => (v) => setC((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  React.useEffect(() => {
    if (!open) return;
    (setCheck(null), setHqEdit(false));
    setC(
      client
        ? {
            ...emptyClient(),
            ...client,
            deliverySame: !!client.hq && client.deliverySame !== false,
            deliveryNotes: client.deliveryNotes || '',
            hq: client.hq ? { ...client.hq } : null,
            rates: { ...(client.rates || {}) },
          }
        : { ...emptyClient(), hq: null },
    );
  }, [open]);
  let retail = c.segment === 'retail',
    digits = cuiDigits(c.cui),
    fresh = check && check.company.cui === digits ? check : null,
    company = fresh?.company || (client?.company && client.company.cui === digits ? client.company : null),
    legacy = !!client && !client.company && c.cui === (client.cui || ''),
    hq = c.hq,
    // 2.14.0: CUI-ul scris se confirmă la ANAF (și la retail; fără CUI: persoană fizică) și adresa de livrare e completă.
    idOk = retail ? !!c.name.trim() && (!digits || !!company || legacy) : !!company || legacy,
    ownAddress = retail || !hq || !c.deliverySame,
    addressOk = ownAddress
      ? !!(c.county && c.city?.trim() && c.address?.trim())
      : !!(hq?.street?.trim() && hq?.city?.trim() && hq?.county),
    canSave = idOk && addressOk,
    countyOptions = [
      { value: '', label: 'Alege județul' },
      ...counties.map((x) => ({ value: x.id, label: x.name })),
    ];
  async function verify() {
    if (!digits || !cuiValid(digits)) {
      toast.error('CUI-ul nu este valid: verifică cifrele (prefixul RO este opțional).');
      return;
    }
    setChecking(true);
    try {
      let r = await apiRequest('anaf/company', { cui: c.cui });
      setCheck(r);
      let h = r.company.hq;
      setC((x) => ({
        ...x,
        cui: r.company.cuiDisplay,
        name: r.company.name,
        // Același client, deja confirmat: păstrăm sediul confirmat; altfel îl preluăm din registru.
        hq:
          client?.company?.cui === r.company.cui && x.hq
            ? x.hq
            : { street: h.street, city: h.city, county: h.county || '', postalCode: h.postalCode },
        deliverySame: x.hq || !client ? x.deliverySame : true,
        phone: x.phone || r.company.phone || '',
      }));
      setHqEdit(false);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setChecking(false);
    }
  }
  async function save() {
    setBusy(true);
    try {
      let body = { ...c };
      for (let k of [
        'products',
        'createdAt',
        'createdBy',
        'updatedAt',
        'updatedBy',
        'history',
        'company',
        'delivery',
        'confirmedAt',
        'confirmedBy',
        'addressHistory',
        'hq',
        'workPoints',
      ])
        delete body[k];
      isAdmin || (delete body.rates, delete body.paymentDays, delete body.paymentNote);
      delete body.workPoints;
      fresh && (body.anafProof = fresh.proof);
      hqEdit && hq && (body.hq = hq);
      body.deliverySame = !retail && !!hq && c.deliverySame;
      let r = await apiRequest('client/save', { client: body });
      toast.success(client ? 'Clientul a fost actualizat.' : 'Clientul a fost adăugat.');
      onSaved(r);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  let setHq = (k) => (v) => setC((x) => ({ ...x, hq: { ...x.hq, [k]: v?.target ? v.target.value : v } }));
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog client-dialog">
        <DialogHeader>
          <DialogTitle>{client ? 'Modifică clientul' : 'Client nou'}</DialogTitle>
          <DialogDescription>
            CUI-ul se confirmă în registrul ANAF, iar denumirea și sediul social se preiau de acolo. Categoria
            și politica sunt interne: nu apar în oferte sau în fișa trimisă clientului.
          </DialogDescription>
        </DialogHeader>
        <div className="client-form">
          <Field label="Categorie internă">
            <NativeSelect
              label="Categoria internă a clientului"
              value={c.segment}
              options={Object.entries(segmentNames).map(([value, label]) => ({ value, label }))}
              onChange={set('segment')}
            />
          </Field>
          {retail ? (
            <>
              <Field label="Nume și prenume">
                <Input
                  aria-label="Denumirea clientului"
                  value={c.name}
                  maxLength={250}
                  onChange={set('name')}
                />
              </Field>
              <div className="client-cui">
                <Field label="CUI (gol pentru persoană fizică)">
                  <Input aria-label="CUI client" value={c.cui} maxLength={40} onChange={set('cui')} />
                </Field>
                {digits && (
                  <Button
                    variant={company && !fresh ? 'outline' : 'default'}
                    disabled={checking}
                    onClick={verify}
                  >
                    {checking ? (
                      <LoaderCircleIcon size={14} className="animate-spin" />
                    ) : (
                      <ShieldCheckIcon size={14} />
                    )}
                    {checking ? 'Se verifică…' : company ? 'Reverifică la ANAF' : 'Verifică la ANAF'}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="client-cui">
              <Field label="CUI">
                <Input
                  aria-label="CUI client"
                  value={c.cui}
                  maxLength={40}
                  placeholder="ex. RO12345678"
                  onChange={set('cui')}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), verify())}
                />
              </Field>
              <Button
                variant={company && !fresh ? 'outline' : 'default'}
                disabled={checking || !digits}
                onClick={verify}
              >
                {checking ? (
                  <LoaderCircleIcon size={14} className="animate-spin" />
                ) : (
                  <ShieldCheckIcon size={14} />
                )}
                {checking ? 'Se verifică…' : company ? 'Reverifică la ANAF' : 'Verifică la ANAF'}
              </Button>
            </div>
          )}
          {(!retail || digits) && (
            <div className="span-all client-anaf">
              {company ? (
                <>
                  <div className="client-anaf-head">
                    <b>{company.name}</b>
                    <span className="chip green">
                      <ShieldCheckIcon size={12} /> Verificat ANAF {fmtDate(company.checkedAt)}
                    </span>
                  </div>
                  <small>
                    {[
                      'CUI ' + company.cuiDisplay,
                      company.regCom,
                      company.vatPayer ? 'plătitor de TVA' : 'neplătitor de TVA',
                      company.inactive && 'inactiv fiscal',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                  {(fresh?.warnings || []).map((w) => (
                    <small key={w} className="flex-warn">
                      {w}
                    </small>
                  ))}
                  <div className="client-hq">
                    <span>
                      Sediul social: <b>{addressText(hq, counties) || '—'}</b>
                      {client?.confirmedAt && <em> · confirmat de client {fmtDate(client.confirmedAt)}</em>}
                    </span>
                    {!hqEdit && (
                      <button className="text-link" onClick={(e) => (e.preventDefault(), setHqEdit(true))}>
                        Corectează
                      </button>
                    )}
                  </div>
                  {hqEdit && (
                    <div className="client-address-grid">
                      <Field label="Stradă, număr, bloc">
                        <Input
                          aria-label="Strada sediului social"
                          value={hq?.street || ''}
                          maxLength={300}
                          onChange={setHq('street')}
                        />
                      </Field>
                      <Field label="Localitate">
                        <Input
                          aria-label="Localitatea sediului social"
                          value={hq?.city || ''}
                          maxLength={200}
                          onChange={setHq('city')}
                        />
                      </Field>
                      <Field label="Județ">
                        <NativeSelect
                          label="Județul sediului social"
                          value={hq?.county || ''}
                          options={countyOptions}
                          onChange={setHq('county')}
                        />
                      </Field>
                      <Field label="Cod poștal">
                        <Input
                          aria-label="Codul poștal al sediului"
                          value={hq?.postalCode || ''}
                          maxLength={6}
                          onChange={setHq('postalCode')}
                        />
                      </Field>
                    </div>
                  )}
                </>
              ) : legacy ? (
                <p className="flex-warn">
                  <b>{client.name}</b> a fost adăugat înainte de verificarea la ANAF. Apasă „Verifică la ANAF”
                  pentru a prelua denumirea oficială și sediul social; până atunci denumirea și CUI-ul nu se
                  pot modifica.
                </p>
              ) : (
                <p className="muted">
                  Scrie CUI-ul și apasă „Verifică la ANAF”: denumirea, nr. de înregistrare și sediul social se
                  completează din registru. Fără verificare clientul nu se poate salva.
                </p>
              )}
            </div>
          )}
          <div className="span-all client-delivery">
            <h4>{retail ? 'Adresa de livrare' : 'Adresa de descărcare'}</h4>
            {!retail && hq && (
              <CheckboxField
                checked={c.deliverySame}
                onChange={(v) =>
                  // Altă adresă de descărcare: pornim de la județul și localitatea sediului.
                  setC((x) => ({
                    ...x,
                    deliverySame: v,
                    ...(!v && !x.county ? { county: x.hq?.county || '', city: x.hq?.city || '' } : {}),
                  }))
                }
              >
                Aceeași cu sediul social
              </CheckboxField>
            )}
          </div>
          {(retail || !hq || !c.deliverySame) && (
            <>
              <Field label="Județ">
                <NativeSelect
                  label="Județul clientului"
                  value={c.county}
                  options={countyOptions}
                  onChange={set('county')}
                />
              </Field>
              <Field label="Localitate">
                <Input
                  aria-label="Localitatea clientului"
                  value={c.city}
                  maxLength={250}
                  onChange={set('city')}
                />
              </Field>
              <Field label="Stradă, număr">
                <Input
                  aria-label="Adresa clientului"
                  value={c.address}
                  maxLength={500}
                  onChange={set('address')}
                />
              </Field>
            </>
          )}
          <div className="span-all">
            <Field label="Indicații pentru descărcare (opțional)">
              <Input
                aria-label="Indicații pentru descărcare"
                value={c.deliveryNotes}
                maxLength={500}
                placeholder="program, rampă, acces camion…"
                onChange={set('deliveryNotes')}
              />
            </Field>
          </div>
          <Field label="Persoană de contact">
            <Input
              aria-label="Persoana de contact"
              value={c.contactName}
              maxLength={250}
              onChange={set('contactName')}
            />
          </Field>
          <Field label="E-mail">
            <Input aria-label="E-mail client" value={c.email} maxLength={250} onChange={set('email')} />
          </Field>
          <Field label="Telefon">
            <Input aria-label="Telefon client" value={c.phone} maxLength={60} onChange={set('phone')} />
          </Field>
          <div className="span-all">
            <Field label="Observații interne">
              <Textarea value={c.notes} maxLength={3000} onChange={set('notes')} />
            </Field>
          </div>
          {isAdmin && (
            <div className="span-all client-payment" data-client-payment>
              <h4>Termen de plată agreat (doar administrator)</h4>
              <p className="help-text">
                Apare evidențiat clientului în portal și intră în contract. Gol = fără termen agreat.
              </p>
              <div className="client-payment-grid">
                <Field label="Termen de plată">
                  <UnitNumberInput
                    unit="zile"
                    integer
                    label="Termen de plată (zile)"
                    value={c.paymentDays ?? null}
                    placeholder="—"
                    onChange={(v) => setC((x) => ({ ...x, paymentDays: v == null ? null : Math.round(v) }))}
                  />
                </Field>
                <Field label="Condiții de plată (opțional)">
                  <Input
                    aria-label="Condiții de plată"
                    maxLength={300}
                    placeholder="ex. prin ordin de plată, de la data facturii"
                    value={c.paymentNote || ''}
                    onChange={set('paymentNote')}
                  />
                </Field>
              </div>
            </div>
          )}
          {isAdmin && (
            <div className="span-all client-rates">
              <h4>Politică specială (opțional, doar administrator)</h4>
              <p className="help-text">
                Adaos propriu pe familie, de exemplu pentru un distribuitor cu volum cumulat mare. Are
                prioritate față de politica categoriei. Nu reduce minimul de fabricație al produselor.
              </p>
              <div className="client-rates-grid">
                {Object.entries(familyNames).map(([k, label]) => (
                  <Field key={k} label={label}>
                    <UnitNumberInput
                      unit="%"
                      percent
                      label={'Adaos special ' + label}
                      value={c.rates?.[k] ?? null}
                      placeholder="politica"
                      onChange={(v) => setC((x) => ({ ...x, rates: { ...(x.rates || {}), [k]: v } }))}
                    />
                  </Field>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex-item-actions">
          {!canSave && (
            <small className="muted" data-save-hint>
              {!idOk
                ? retail
                  ? c.name.trim()
                    ? 'Verifică CUI-ul la ANAF sau lasă-l gol (persoană fizică).'
                    : 'Scrie numele clientului.'
                  : 'Verifică CUI-ul la ANAF pentru a putea salva.'
                : ownAddress
                  ? 'Completează adresa de livrare: județ, localitate, stradă și număr.'
                  : 'Sediul social nu are adresa completă: corectează-l sau alege altă adresă de descărcare.'}
            </small>
          )}
          <Button variant="outline" onClick={onClose}>
            Renunță
          </Button>
          <Button disabled={busy || !canSave} onClick={save}>
            {client ? 'Salvează' : 'Adaugă clientul'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Selectorul de client din ofertare: caută, alege sau adaugă. */
export function ClientPicker({ clients, value, onChange, onCreate }) {
  let [q, setQ] = React.useState(''),
    [open, setOpen] = React.useState(false),
    current = clients.find((c) => c.id === value),
    list = clients
      .filter(
        (c) =>
          c.active !== false && foldSearchText(`${c.name} ${c.cui} ${c.city}`).includes(foldSearchText(q)),
      )
      .slice(0, 30);
  return (
    <div className="client-picker">
      {current && !open ? (
        <button className="client-picked" onClick={() => setOpen(true)} aria-label="Schimbă clientul">
          <b>{current.name}</b>
          <small>
            {[current.cui, current.city, segmentNames[current.segment]].filter(Boolean).join(' · ')}
          </small>
        </button>
      ) : (
        <div className="client-search">
          <SearchIcon size={14} />
          <Input
            aria-label="Caută clientul"
            placeholder="Caută clientul (denumire, CUI, localitate)…"
            value={q}
            autoFocus={open}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setOpen(true)}
          />
        </div>
      )}
      {open && (
        <div className="client-options" role="listbox">
          {list.map((c) => (
            <button
              key={c.id}
              role="option"
              aria-selected={c.id === value}
              onClick={(e) => {
                // În formular selectorul stă într-un <label>: fără preventDefault, clicul ar redeschide lista.
                (e.preventDefault(), onChange(c), setOpen(false), setQ(''));
              }}
            >
              <b>{c.name}</b>
              <small>{[c.cui, c.city, segmentNames[c.segment]].filter(Boolean).join(' · ')}</small>
              {c.offerIssues?.length > 0 && (
                <small className="client-option-issue">De completat: {c.offerIssues.join('; ')}</small>
              )}
            </button>
          ))}
          {!list.length && <p className="muted">Niciun client găsit.</p>}
          <div className="client-options-foot">
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => (e.preventDefault(), setOpen(false), onCreate())}
            >
              <PlusIcon size={13} />
              Client nou
            </Button>
            {value && (
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => (e.preventDefault(), onChange(null), setOpen(false))}
              >
                Fără client
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={(e) => (e.preventDefault(), setOpen(false))}>
              Închide
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Sparkline({ points }) {
  if (points.length < 2) return null;
  let vals = points.map((p) => p.unitPrice),
    min = Math.min(...vals),
    max = Math.max(...vals),
    w = 90,
    h = 22,
    xy = vals.map((v, i) => [
      (i / (vals.length - 1)) * w,
      max === min ? h / 2 : h - ((v - min) / (max - min)) * (h - 4) - 2,
    ]);
  return (
    <svg className="sparkline" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      <polyline
        fill="none"
        stroke="#3f6fb0"
        strokeWidth="1.5"
        points={xy.map((p) => p.join(',')).join(' ')}
      />
      <circle cx={xy.at(-1)[0]} cy={xy.at(-1)[1]} r="2" fill="#3f6fb0" />
    </svg>
  );
}

function OfferChains({ offers, onOpen }) {
  let chains = new Map();
  for (let o of [...offers].reverse()) {
    let root =
      o.rootId || (o.parentId ? offers.find((x) => x.id === o.parentId)?.rootId || o.parentId : o.id);
    chains.has(root) || chains.set(root, []);
    chains.get(root).push(o);
  }
  return (
    <div className="offer-chains">
      {[...chains.values()].reverse().map((chain) => (
        <section key={chain[0].id} className="offer-chain">
          {chain.map((o, i) => (
            <div key={o.id} className="offer-rev">
              <div className="offer-rev-head">
                <span className="chip">
                  {o.revision ? 'Rev. ' + o.revision : i === 0 ? 'Inițială' : 'Revizie'}
                </span>
                <button className="row-link" onClick={() => onOpen(o.id)}>
                  <b>{o.number}</b>
                  <small>
                    {fmtDate(o.date)} · {o.title} · {o.lines.length}{' '}
                    {o.lines.length === 1 ? 'poziție' : 'poziții'} · {o.author}
                  </small>
                </button>
                {o.orders.length > 0 && (
                  <span className="chip green">
                    <ClipboardCheckIcon size={12} /> Comandă confirmată
                  </span>
                )}
              </div>
              {o.changes && (
                <ul className="offer-rev-changes">
                  {o.changes.added.length > 0 && <li>Produse noi: {o.changes.added.join(', ')}</li>}
                  {o.changes.removed.length > 0 && <li>Scoase: {o.changes.removed.join(', ')}</li>}
                  {o.changes.config.map((c, k) => (
                    <li key={'c' + k}>
                      Configurație schimbată la {c.name}: {c.before || '—'} → {c.after || '—'}
                    </li>
                  ))}
                  {o.changes.price.map((c, k) => (
                    <li key={'p' + k}>
                      {c.name}: {money(c.before, o.retail)} → {money(c.after, o.retail)} lei/{c.unit} (
                      {c.before
                        ? (c.after >= c.before ? '+' : '') +
                          formatNumber(((c.after - c.before) / c.before) * 100, 1) +
                          '%'
                        : '—'}
                      )
                    </li>
                  ))}
                  {!o.changes.added.length &&
                    !o.changes.removed.length &&
                    !o.changes.config.length &&
                    !o.changes.price.length && <li>Fără modificări față de versiunea anterioară.</li>}
                </ul>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

export function ClientsPage({
  data,
  isAdmin,
  onNewOffer,
  onOpenOffer,
  onReloadData,
  onAddProducts,
  onOfferRequest,
}) {
  let clients = data.clients || [],
    [q, setQ] = React.useState(''),
    [seg, setSeg] = React.useState('all'),
    [sel, setSel] = React.useState(clients[0]?.id || null),
    [sheet, setSheet] = React.useState(null),
    [tab, setTab] = React.useState('prices'),
    // Pe telefon: lista clienților sau fișa unui client (ca în aplicația mobilă Salesforce).
    narrow = useNarrow(),
    [mobileRecord, setMobileRecord] = React.useState(false),
    // Salt din Cheltuieli (materie primă → reperul configurat al clientului).
    _focus = useFocus(
      'clients',
      (t) => t.clientId && (setSel(t.clientId), setTab(t.tab || 'prices'), setMobileRecord(true)),
    ),
    [form, setForm] = React.useState(null),
    [productDialog, setProductDialog] = React.useState(null),
    [drawing, setDrawing] = React.useState(null),
    load = React.useCallback(async (id) => {
      if (!id) return setSheet(null);
      try {
        setSheet(await apiRequest('client/' + id));
      } catch (e) {
        toast.error(e.message);
      }
    }, []);
  React.useEffect(() => {
    load(sel);
  }, [sel]);
  let list = clients.filter(
      (c) =>
        (seg === 'all' || c.segment === seg) &&
        foldSearchText(`${c.name} ${c.cui} ${c.city} ${c.contactName}`).includes(foldSearchText(q)),
    ),
    c = sheet?.client,
    fs = { materials: data.flexCatalog?.materials || [], recipes: data.flexCatalog?.recipes || [] },
    famOf = (cfg) => (data.flexCatalog?.families || []).find((f) => f.id === cfg.familyId),
    countyName = (id) => data.counties.find((x) => x.id === id)?.name || '';
  async function saveProduct(item) {
    try {
      let r = await apiRequest('client/product', {
        clientId: c.id,
        product: { id: productDialog?.id ?? null, name: item.name, config: item.config },
      });
      r.reused
        ? toast.info(
            'Clientul are deja acest reper („' +
              (r.products.find((p) => p.id === r.savedProductId)?.name || '') +
              '”): nu s-a creat un duplicat.',
          )
        : toast.success('Produsul clientului a fost salvat.');
      (setProductDialog(null), load(c.id), onReloadData?.());
    } catch (e) {
      toast.error(e.message);
    }
  }
  return (
    <div className={'clients-page' + (narrow ? (mobileRecord ? ' show-record' : ' show-list') : '')}>
      <aside className="panel clients-list">
        <ListHeader
          icon={ContactIcon}
          tone="brand"
          title="Clienți"
          count={list.length}
          unit={['client', 'clienți']}
        />
        <div className="clients-list-tools">
          <Input
            aria-label="Caută client"
            placeholder="Caută client…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <NativeSelect
            label="Filtru categorie"
            value={seg}
            options={[
              { value: 'all', label: 'Toate categoriile' },
              ...Object.entries(segmentNames).map(([value, label]) => ({ value, label })),
            ]}
            onChange={setSeg}
          />
          <Button size="sm" onClick={() => setForm({ client: null })}>
            <PlusIcon size={14} />
            Client
          </Button>
        </div>
        <div className="clients-items">
          {list.map((x) => (
            <button
              key={x.id}
              data-selected={x.id === sel || undefined}
              onClick={() => (setSel(x.id), setMobileRecord(true), narrow && window.scrollTo(0, 0))}
            >
              <b>
                {x.name}
                {x.portalRequests > 0 && (
                  <span className="chip amber" title="Cereri noi din portal">
                    {x.portalRequests} {x.portalRequests === 1 ? 'cerere' : 'cereri'}
                  </span>
                )}
              </b>
              <small>
                {[
                  x.city || countyName(x.county),
                  segmentNames[x.segment],
                  x.products ? x.products + (x.products === 1 ? ' produs' : ' produse') : '',
                  x.portal === 'active' ? 'portal activ' : x.portal === 'invited' ? 'invitat în portal' : '',
                  x.verified === false ? 'CUI neverificat' : '',
                  x.offerIssues?.length && x.verified !== false ? 'de completat pentru oferte' : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </button>
          ))}
          {!list.length && <p className="muted panel-pad">Niciun client. Adaugă primul client.</p>}
        </div>
      </aside>
      <section className="client-sheet">
        {!c ? (
          <p className="muted panel-pad">Alege un client din listă.</p>
        ) : (
          <>
            {narrow && (
              <button type="button" className="rec-back" onClick={() => setMobileRecord(false)}>
                <ArrowLeftIcon size={16} />
                Toți clienții
              </button>
            )}
            <div className="client-head">
              <RecordHeader
                icon={ContactIcon}
                tone="brand"
                objectLabel={'Client · categorie internă: ' + segmentNames[c.segment]}
                title={c.name}
                subtitle={[
                  c.cui && 'CUI ' + c.cui,
                  c.company?.regCom,
                  c.company && (c.company.vatPayer ? 'plătitor TVA' : 'neplătitor TVA'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                badges={
                  <div className="client-verify">
                    {c.company ? (
                      <Badge tone="green">
                        <ShieldCheckIcon size={12} /> CUI verificat ANAF {fmtDate(c.company.checkedAt)}
                      </Badge>
                    ) : (
                      (c.segment !== 'retail' || cuiDigits(c.cui)) && (
                        <Badge tone="amber">CUI neverificat la ANAF</Badge>
                      )
                    )}
                    {sheet.offerIssues?.length > 0 && (
                      <Badge tone="amber" data-offer-blocked>
                        Nu poate primi oferte: {sheet.offerIssues.join('; ')}. Apasă „Editează”.
                      </Badge>
                    )}
                    {c.company?.inactive && <Badge tone="amber">Inactiv fiscal</Badge>}
                    {c.confirmedAt ? (
                      <Badge tone="green" title={c.confirmedBy || ''}>
                        Date confirmate de client {fmtDate(c.confirmedAt)}
                      </Badge>
                    ) : (
                      sheet.portal && <Badge>Datele nu sunt încă confirmate de client</Badge>
                    )}
                    {isAdmin && Object.entries(c.rates || {}).some(([, v]) => v != null) && (
                      <Badge tone="amber">
                        Politică specială:{' '}
                        {Object.entries(c.rates)
                          .filter(([, v]) => v != null)
                          .map(([k, v]) => familyNames[k] + ' ' + formatNumber(v * 100, 1) + '%')
                          .join(', ')}
                      </Badge>
                    )}
                  </div>
                }
                visibleActions={3}
                actions={[
                  {
                    key: 'offer',
                    label: 'Ofertă nouă',
                    icon: ArrowUpRightIcon,
                    variant: 'brand',
                    onClick: () => onNewOffer(c),
                  },
                  { key: 'edit', label: 'Editează', icon: PencilIcon, onClick: () => setForm({ client: c }) },
                  {
                    key: 'pdf',
                    label: 'Fișă PDF',
                    icon: FileTextIcon,
                    onClick: () => window.open('api/client/' + c.id + '/pdf', '_blank'),
                  },
                  {
                    key: 'download',
                    label: 'Descarcă fișa PDF',
                    icon: DownloadIcon,
                    href: 'api/client/' + c.id + '/pdf?download=1',
                  },
                ]}
                fields={[
                  { label: 'Localitate', value: c.city || countyName(c.county) || '—' },
                  { label: 'Persoana de contact', value: c.contactName || '—' },
                  { label: 'Telefon', value: c.phone || '—' },
                  { label: 'E-mail', value: c.email || '—' },
                  // 2.24.0: termenul de plată agreat (îl vede și clientul în portal; contractele îl preiau)
                  {
                    label: 'Termen de plată',
                    value:
                      c.paymentDays == null
                        ? 'neagreat'
                        : c.paymentDays === 0
                          ? 'la livrare'
                          : c.paymentDays + ' zile',
                  },
                  { label: 'Oferte emise', value: sheet.offers.length },
                  {
                    label: 'Comenzi',
                    value: sheet.offers.reduce((n, o) => n + o.orders.length, 0),
                  },
                ]}
              />
            </div>
            <RecordLayout
              mainLabel="Activitate"
              asideLabel="Detalii"
              main={
                <div className="client-main">
                  <div className="client-tabs" role="tablist">
                    {[
                      ['prices', 'Ultimele prețuri', sheet.lastPrices.length],
                      ['offers', 'Oferte și revizii', sheet.offers.length],
                      ['evolution', 'Evoluția prețurilor', Object.keys(sheet.evolution).length],
                      ['products', 'Produsele clientului', (c.products || []).length],
                      ['orders', 'Comenzi', sheet.offers.reduce((n, o) => n + o.orders.length, 0)],
                      ['portal', 'Cereri din portal', (sheet.portalRequests || []).length],
                      // 2.24.0: contractul, documentele firmei și punctele de lucru
                      ['docs', 'Documente', null],
                      ['points', 'Puncte de lucru', (c.workPoints || []).length],
                    ].map(([k, label, n]) => (
                      <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                        {label} {n != null && <small>{n}</small>}
                      </button>
                    ))}
                  </div>
                  {tab === 'prices' && (
                    <table className="client-table">
                      <thead>
                        <tr>
                          <th>Produs / specificații</th>
                          <th className="num">Ultimul preț</th>
                          <th>Data</th>
                          <th>Oferta</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sheet.lastPrices.map((l) => (
                          <tr key={l.key}>
                            <td>
                              <b>{l.name}</b>
                              <small>
                                {l.spec}
                                {l.minimumText ? ' · ' + l.minimumText : ''}
                              </small>
                            </td>
                            <td className="num">
                              <b>{money(l.unitPrice, l.retail)}</b> lei/{l.unit}
                              <small>{l.retail ? 'TVA inclus' : 'fără TVA'}</small>
                              {l.listPrice != null && (
                                <small className="negotiated-note">
                                  negociat · listă <s>{money(l.listPrice, l.retail)}</s>
                                </small>
                              )}
                            </td>
                            <td>{fmtDate(l.date)}</td>
                            <td>
                              <button className="row-link" onClick={() => onOpenOffer(l.offerId)}>
                                {l.number}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {tab === 'prices' && !sheet.lastPrices.length && (
                    <p className="muted panel-pad">Nicio ofertă emisă încă.</p>
                  )}
                  {tab === 'offers' && <OfferChains offers={sheet.offers} onOpen={onOpenOffer} />}
                  {tab === 'evolution' && (
                    <table className="client-table">
                      <thead>
                        <tr>
                          <th>Produs</th>
                          <th>Evoluție</th>
                          <th>Prețuri ofertate (cele mai noi la dreapta)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sheet.lastPrices.map((l) => {
                          let pts = (sheet.evolution[l.key] || []).filter((p) => p.unit === l.unit);
                          return (
                            <tr key={l.key}>
                              <td>
                                <b>{l.name}</b>
                                <small>lei / {l.unit}</small>
                              </td>
                              <td>
                                <Sparkline points={pts} />
                              </td>
                              <td className="evolution-points">
                                {pts.map((p, i) => (
                                  <span key={i} title={p.number}>
                                    <small>{fmtDate(p.date)}</small>
                                    <b>{money(p.unitPrice, p.retail)}</b>
                                    {i > 0 && pts[i - 1].unitPrice ? (
                                      <em
                                        className={
                                          p.unitPrice > pts[i - 1].unitPrice
                                            ? 'up'
                                            : p.unitPrice < pts[i - 1].unitPrice
                                              ? 'down'
                                              : ''
                                        }
                                      >
                                        {p.unitPrice === pts[i - 1].unitPrice
                                          ? '='
                                          : (p.unitPrice > pts[i - 1].unitPrice ? '+' : '') +
                                            formatNumber(
                                              ((p.unitPrice - pts[i - 1].unitPrice) / pts[i - 1].unitPrice) *
                                                100,
                                              1,
                                            ) +
                                            '%'}
                                      </em>
                                    ) : null}
                                  </span>
                                ))}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                  {tab === 'products' && (
                    <div className="client-products">
                      <div className="client-products-tools">
                        <p className="muted">
                          Repere configurate pentru acest client (dimensiuni, material, imprimare). Se
                          refolosesc la ofertare; fiecare modificare păstrează configurația anterioară în
                          istoric.
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!data.flexCatalog}
                          onClick={() => setProductDialog({})}
                        >
                          <PlusIcon size={13} />
                          Produs configurat
                        </Button>
                      </div>
                      <table className="client-table">
                        <tbody>
                          {(c.products || []).map((p) => {
                            let fam = famOf(p.config),
                              geo = null,
                              cfg = p.config;
                            try {
                              cfg = flexApplyRecipe(fs, p.config);
                              geo = fam && flexGeometry(fs, fam, cfg);
                            } catch {}
                            let thumb = fam ? flexDrawingSvg(fam, cfg, flexMaterialText(fs, cfg), false) : '';
                            return (
                              <tr key={p.id}>
                                <td className="client-product-cell">
                                  {thumb && (
                                    <button
                                      type="button"
                                      className="client-product-thumb"
                                      title="Desenul tehnic"
                                      aria-label={'Desenul tehnic · ' + p.name}
                                      onClick={() => setDrawing({ fs, fam, cfg, title: p.name })}
                                      dangerouslySetInnerHTML={{ __html: thumb }}
                                    />
                                  )}
                                  <b>{p.name}</b>
                                  <small>
                                    {fam
                                      ? fam.name + ' · ' + flexSpecText(fs, fam, p.config, geo)
                                      : 'Familie inactivă'}
                                  </small>
                                  {p.history?.length > 0 && (
                                    <small>
                                      {p.history.length} configurații anterioare · ultima modificare{' '}
                                      {fmtDate(p.updatedAt)}
                                    </small>
                                  )}
                                </td>
                                <td className="num">
                                  <Button size="sm" variant="ghost" onClick={() => setProductDialog(p)}>
                                    <PencilIcon size={13} />
                                    Editează
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={!fam}
                                    onClick={() => onAddProducts(c, [p])}
                                  >
                                    Ofertează
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {!(c.products || []).length && (
                        <p className="muted panel-pad">Niciun produs configurat salvat.</p>
                      )}
                    </div>
                  )}
                  {tab === 'docs' && <ClientDocsPanel key={c.id} client={c} />}
                  {tab === 'points' && (
                    <WorkPointsPanel
                      client={c}
                      counties={data.counties}
                      onChanged={() => (load(c.id), onReloadData?.())}
                    />
                  )}
                  {tab === 'portal' && (
                    <PortalRequests
                      requests={sheet.portalRequests || []}
                      onChanged={() => (load(c.id), onReloadData?.())}
                      // 2.17.0: cererea se închide singură la emiterea ofertei („Ofertată”, cu numărul ei).
                      onOffer={(r) => onOfferRequest?.(c, r)}
                    />
                  )}
                  {tab === 'orders' && (
                    <div className="client-orders">
                      {sheet.offers
                        .flatMap((o) => o.orders.map((x) => ({ ...x, offer: o })))
                        .map((x) => (
                          <section key={x.id} className="client-order">
                            <h4>
                              Comandă din {fmtDate(x.createdAt)} · oferta{' '}
                              <button className="row-link" onClick={() => onOpenOffer(x.offerId)}>
                                {x.offerNumber}
                              </button>
                              {' · '}
                              {formatNumber(x.total, 2)} lei {x.retail ? 'cu TVA' : 'fără TVA'}
                            </h4>
                            <table className="client-table">
                              <tbody>
                                {x.lines.map((l) => (
                                  <tr key={l.key}>
                                    <td>
                                      <b>{l.name}</b>
                                      <small>{l.spec || ''}</small>
                                    </td>
                                    <td className="num">
                                      {formatNumber(l.quantity, l.unit === 'kg' ? 2 : 0)} {l.unit}
                                      {l.kg != null && <small>≈ {formatNumber(l.kg, 1)} kg</small>}
                                    </td>
                                    <td className="num">
                                      {l.grams != null ? formatNumber(l.grams, 3) + ' g/buc' : ''}
                                      {l.pieces != null && <small>{formatNumber(l.pieces, 0)} buc</small>}
                                    </td>
                                    <td className="num">
                                      {money(l.unitPrice, x.retail)} lei/{l.unit}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            {x.note && <p className="muted">{x.note}</p>}
                          </section>
                        ))}
                      {!sheet.offers.some((o) => o.orders.length) && (
                        <p className="muted panel-pad">
                          Nicio comandă confirmată. Confirmarea se face din oferta emisă.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              }
              aside={
                <>
                  <RecordSection id="client-addresses" title="Adrese">
                    <FieldGrid columns={1}>
                      {c.hq && (
                        <FieldItem label="Sediul social">
                          <span className="client-addr">{addressText(c.hq, data.counties)}</span>
                        </FieldItem>
                      )}
                      <FieldItem
                        label={c.segment === 'retail' ? 'Adresa de livrare' : 'Adresa de descărcare'}
                        hint={c.deliveryNotes}
                      >
                        <span className="client-addr">
                          <b>
                            {c.hq && c.deliverySame
                              ? 'aceeași cu sediul social'
                              : addressText(
                                  c.delivery || { street: c.address, city: c.city, county: c.county },
                                  data.counties,
                                ) || '—'}
                          </b>
                        </span>
                      </FieldItem>
                    </FieldGrid>
                  </RecordSection>
                  <RecordSection id="client-contact" title="Contact și categorie">
                    <FieldGrid columns={1}>
                      <FieldItem label="Persoana de contact">
                        {[c.contactName, c.phone, c.email].filter(Boolean).join(' · ') || '—'}
                      </FieldItem>
                      <FieldItem label="Categoria (internă, nu se arată clientului)">
                        <span className="chip">Categorie internă: {segmentNames[c.segment]}</span>
                      </FieldItem>
                      {c.notes && <FieldItem label="Observații">{c.notes}</FieldItem>}
                    </FieldGrid>
                  </RecordSection>
                  <RelatedCard icon={UsersIcon} tone="teal" title="Portalul clientului">
                    <PortalAccess
                      client={c}
                      portal={sheet.portal}
                      onChanged={() => (load(c.id), onReloadData?.())}
                    />
                  </RelatedCard>
                </>
              }
            />
          </>
        )}
      </section>
      <ClientForm
        open={!!form}
        client={form?.client}
        counties={data.counties}
        isAdmin={isAdmin}
        onClose={() => setForm(null)}
        onSaved={async (r) => {
          setForm(null);
          await onReloadData?.();
          setSel(r.id);
          load(r.id);
        }}
      />
      <DrawingDialog target={drawing} onClose={() => setDrawing(null)} />
      <FlexItemDialog
        catalog={data.flexCatalog}
        open={!!productDialog}
        mode="client"
        client={c}
        initial={
          productDialog?.id
            ? { config: productDialog.config, name: productDialog.name, clientProductId: productDialog.id }
            : null
        }
        onClose={() => setProductDialog(null)}
        onSave={saveProduct}
      />
    </div>
  );
}

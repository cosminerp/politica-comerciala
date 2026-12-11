import * as React from 'react';
import { toast } from 'sonner';
import './purchase.css';
import {
  CheckIcon,
  FileTextIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwClockIcon,
  RotateCcwIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  TruckIcon,
} from '../../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { Field, Input, NativeSelect, UnitNumberInput } from '../../components/ui/form-controls';
import { familyNames, formatNumber } from '../../lib/format';
import { addSupplier } from '../../engine/suppliers';
import { focusTo } from '../../lib/focus';
import {
  FieldGrid,
  FieldItem,
  RecordHeader,
  RecordLayout,
  RecordSection,
  RelatedCard,
  Timeline,
} from '../../components/record/Record';
import {
  DEFAULT_PURCHASE_FORMULA,
  PURCHASE_CURRENCIES,
  PURCHASE_FREIGHT_MODES,
  PURCHASE_FORMULA_VARS,
  PURCHASE_UNITS,
  acceptPurchasePrices,
  activePurchaseOffer,
  addPurchaseOffer,
  currencyLabel,
  legacyPurchasePrice,
  materialLabel,
  overridePurchasePrice,
  priceUnitText,
  purchaseInbound,
  purchaseIndexation,
  purchaseMaterials,
  purchaseOffersFor,
  purchasePieceGrams,
  purchaseUnitCost,
  removePurchaseOffer,
  revertPurchaseToIndexed,
  scopeLabel,
  setActivePurchaseOffer,
  setPurchaseBase,
  setPurchaseBaseMaterial,
  setPurchaseMode,
  unitLabel,
  updatePurchaseOffer,
} from '../../engine/purchase';
import {
  PurchaseStatus,
  PurchaseSummary,
  explainPurchaseUnit,
  fmtMaterial,
  fmtPct,
  fmtPrice,
  fmtSigned,
  materialOptions,
  openMaterial,
  priceDecimals,
  shortEdition,
} from './purchase-ui';
import { AchPricesCard } from './AchPricesCard';
import { CalcValue } from '../../components/CalcValue';

// Costul de achiziție al unui produs, ca pagină de înregistrare: antetul cu câmpurile-cheie și acțiunile,
// secțiunile (furnizorul, prețul de referință, regula de indexare, calculul) și listele asociate
// (furnizorii produsului, istoricul prețului).

var KIND = {
  base: 'Preț nou de la furnizor (bază)',
  accept: 'Preț calculat aprobat',
  revert: 'Revenire la calcul automat',
  manual: 'Override manual',
  mode: 'Mod de preț',
  rule: 'Regula de indexare',
  setting: 'Setare',
  supplier: 'Furnizor',
};
var KIND_LOOK = {
  base: { icon: TruckIcon, tone: 'blue' },
  accept: { icon: CheckIcon, tone: 'green' },
  revert: { icon: RotateCcwIcon, tone: 'green' },
  manual: { icon: PencilIcon, tone: 'amber' },
  mode: { icon: SlidersHorizontalIcon, tone: 'neutral' },
  rule: { icon: SlidersHorizontalIcon, tone: 'violet' },
  setting: { icon: SlidersHorizontalIcon, tone: 'neutral' },
  supplier: { icon: TruckIcon, tone: 'neutral' },
};
var when = (iso) =>
  iso ? new Date(iso).toLocaleDateString('ro-RO') + ' ' + new Date(iso).toTimeString().slice(0, 5) : '';
var fromText = (state, from) =>
  from === 'offer'
    ? 'propriu acestui furnizor'
    : from
      ? 'din regula familiei ' + scopeLabel(state, from)
      : 'implicit';
var supplierOf = (state, o) =>
  state.suppliers.find((s) => s.id === o.supplierId)?.name || o.supplierName || '';

/** Operațiile care pot fi refuzate se încearcă întâi pe o copie (o eroare în editarea stării ar bloca pagina). */
function useSafeEdit(state, edit) {
  return (fn) => {
    try {
      fn(structuredClone(state));
    } catch (e) {
      toast.error(e.message);
      return false;
    }
    edit(fn);
    return true;
  };
}

export function PurchaseDialog({ state, edit, locked, productId, onClose, go, productLink = true }) {
  let p = productId ? state.products.find((x) => x.id === productId) : null,
    offers = p ? purchaseOffersFor(state, p) : [],
    active = p ? activePurchaseOffer(state, p) : null,
    [sel, setSel] = React.useState(null),
    [form, setForm] = React.useState(null),
    o = offers.find((x) => x.id === sel) || active || offers[0] || null,
    safe = useSafeEdit(state, edit),
    legacy = p && !offers.length ? legacyPurchasePrice(state, p) : null;
  React.useEffect(() => (setSel(null), setForm(null)), [productId]);
  React.useEffect(() => setForm(null), [o?.id]);
  let addOffer = () => {
    // Același id și în copia de verificare, și în ediție.
    let id = 'po-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36));
    safe((s) => addPurchaseOffer(s, p.id, { id })) && setSel(id);
  };
  return (
    <Dialog open={!!p} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog purchase-dialog" saveScope="edition" autoPrimary={false}>
        {p && !offers.length && (
          <div className="purchase-dialog-body">
            <RecordHeader
              icon={ShoppingBagIcon}
              tone="violet"
              objectLabel={'Cost de achiziție · ' + (familyNames[p.family] || p.family)}
              title={p.name}
              titleAs={DialogTitle}
              subtitleAs={DialogDescription}
              subtitle={
                'Se vinde la ' + p.unit + '. Produsul nu are încă un furnizor și un preț de achiziție.'
              }
              fields={[
                legacy && { label: 'Preț din fișa produsului', value: fmtPrice(legacy.price, legacy) },
                { label: 'Stare', value: <PurchaseStatus status={legacy ? 'manual' : 'no-base'} /> },
              ]}
            />
            <RecordSection id="purchase-start" title="Primul furnizor">
              <p className="help-text">
                {legacy
                  ? 'Prețul din fișa produsului devine prețul de referință al primului furnizor (cu istoric de acum înainte).'
                  : 'Adaugă furnizorul și prețul primit de la el. Apoi poți lega prețul de o materie primă.'}
              </p>
              <div>
                <Button disabled={locked} onClick={() => safe((s) => addPurchaseOffer(s, p.id))}>
                  <PlusIcon size={14} />
                  Adaugă furnizorul
                </Button>
              </div>
            </RecordSection>
            <AchPricesCard
              state={state}
              product={p}
              offers={offers}
              safe={safe}
              locked={locked}
              onSelect={setSel}
            />
          </div>
        )}
        {p && o && (
          <OfferRecord
            state={state}
            edit={edit}
            safe={safe}
            locked={locked}
            p={p}
            o={o}
            offers={offers}
            active={active}
            onSelect={setSel}
            onAddOffer={addOffer}
            form={form}
            setForm={setForm}
            go={go}
            onClose={onClose}
            productLink={productLink}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function OfferRecord({
  state,
  edit,
  safe,
  locked,
  p,
  o,
  offers,
  active,
  onSelect,
  onAddOffer,
  form,
  setForm,
  go,
  onClose,
  productLink,
}) {
  let ix = purchaseIndexation(state, p, o),
    isActive = o.id === active?.id,
    indexed = o.mode === 'indexed',
    d = priceDecimals(o.unit),
    unitCost = null,
    m = ix.material,
    supplier = supplierOf(state, o);
  try {
    unitCost = isActive ? purchaseUnitCost(state, p, state.config?.fx)?.cost : null;
  } catch {}
  let open = (f) => (
      setForm(f),
      setTimeout(() => document.querySelector('[data-form="' + f + '"] input')?.focus(), 60)
    ),
    actions = locked
      ? []
      : [
          indexed && {
            key: 'accept',
            label: 'Acceptă prețul calculat',
            icon: CheckIcon,
            variant: 'brand',
            disabled: ix.computed == null || (ix.status === 'auto' && o.activeSource !== 'manual'),
            onClick: () => safe((s) => acceptPurchasePrices(s, [o.id])),
          },
          indexed &&
            o.activeSource === 'manual' && {
              key: 'revert',
              label: 'Revenire la calcul automat',
              icon: RotateCcwIcon,
              disabled: ix.computed == null,
              onClick: () => safe((s) => revertPurchaseToIndexed(s, o.id)),
            },
          indexed && {
            key: 'manual',
            label: 'Suprascrie manual…',
            icon: PencilIcon,
            onClick: () => open('manual'),
          },
          {
            key: 'base',
            label: o.base ? 'Preț nou de la furnizor…' : 'Introdu prețul furnizorului',
            icon: TruckIcon,
            variant: indexed ? 'neutral' : 'brand',
            onClick: () => open('base'),
          },
          !isActive && {
            key: 'use',
            label: 'Folosește acest furnizor',
            icon: CheckIcon,
            onClick: () => edit((s) => setActivePurchaseOffer(s, p.id, o.id)),
          },
        ].filter(Boolean),
    primaryCount = actions.length,
    more = [
      productLink &&
        go && {
          key: 'sheet',
          label: 'Fișa produsului',
          icon: FileTextIcon,
          onClick: () => (onClose(), focusTo(go, 'costs', { productId: p.id })),
        },
      !locked && { key: 'add', label: 'Alt furnizor', icon: PlusIcon, onClick: onAddOffer },
      !locked &&
        !isActive && {
          key: 'remove',
          label: (o.history || []).some((h) => h.edition)
            ? 'Dezactivează acest furnizor'
            : 'Șterge acest furnizor',
          icon: Trash2Icon,
          onClick: () => safe((s) => removePurchaseOffer(s, o.id)),
        },
    ].filter(Boolean);
  return (
    <div className="purchase-dialog-body">
      <RecordHeader
        icon={ShoppingBagIcon}
        tone="violet"
        objectLabel={
          'Cost de achiziție · ' + (familyNames[p.family] || p.family) + ' · se vinde la ' + p.unit
        }
        title={p.name}
        titleAs={DialogTitle}
        subtitleAs={DialogDescription}
        subtitle="Prețul activ intră în calculul prețului de vânzare; prețul calculat prin indexare devine activ doar după aprobare. Ofertele emise își păstrează prețurile."
        badges={
          <>
            <PurchaseStatus status={ix.status} />
            {!isActive && <span className="purchase-status">Furnizor neutilizat la preț</span>}
          </>
        }
        actions={[...actions, ...more]}
        visibleActions={primaryCount}
        fields={[
          { label: 'Furnizor', value: supplier || 'necompletat' },
          {
            label: 'Preț activ',
            value: (
              <>
                {fmtPrice(o.activePrice, o)}
                {unitCost != null && (
                  <small>
                    ={' '}
                    <CalcValue id="purchase-unit" explain={() => explainPurchaseUnit(state, p, true)}>
                      {formatNumber(unitCost, 4)} lei / {p.unit}
                    </CalcValue>
                  </small>
                )}
              </>
            ),
          },
          indexed && {
            label: 'Preț calculat',
            value:
              ix.computed != null ? (
                <>
                  {fmtPrice(ix.computed, o)}
                  {ix.diff != null && Math.abs(ix.diff) > 1e-9 && (
                    <small className={ix.diff > 0 ? 'purchase-up' : 'purchase-down'}>
                      {fmtSigned(ix.diff, d)} · {fmtPct(ix.pct)}
                    </small>
                  )}
                </>
              ) : (
                '—'
              ),
          },
          { label: 'Mod', value: indexed ? 'Indexat după materia primă' : 'Manual' },
          indexed && {
            label: 'Materia primă',
            value: m ? (
              <>
                {materialLabel(m)}
                <small>{fmtMaterial(m.price, m)} acum</small>
              </>
            ) : (
              'neselectată'
            ),
          },
          {
            label: 'Bază',
            value: o.base ? <span title={o.base.edition || ''}>{shortEdition(o.base.edition)}</span> : '—',
          },
        ]}
      />
      <RecordLayout
        asideLabel="Furnizori și istoric"
        asideCount={offers.length}
        main={
          <>
            <SupplierSection state={state} edit={edit} safe={safe} locked={locked} p={p} o={o} />
            <LogisticsSection state={state} edit={edit} locked={locked} p={p} o={o} />
            <BaseSection
              edit={edit}
              safe={safe}
              locked={locked}
              o={o}
              ix={ix}
              form={form}
              setForm={setForm}
            />
            <RuleSection state={state} edit={edit} locked={locked} o={o} ix={ix} go={go} onClose={onClose} />
            <CalcSection
              state={state}
              safe={safe}
              locked={locked}
              p={p}
              o={o}
              ix={ix}
              unitCost={unitCost}
              d={d}
              form={form}
              setForm={setForm}
            />
          </>
        }
        aside={
          <>
            <RelatedCard
              icon={TruckIcon}
              tone="blue"
              title="Furnizori"
              count={offers.length}
              actions={
                !locked && (
                  <Button size="sm" variant="outline" onClick={onAddOffer}>
                    <PlusIcon size={13} />
                    Alt furnizor
                  </Button>
                )
              }
            >
              <div className="purchase-offers" role="group" aria-label="Furnizorii produsului">
                {offers.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    className="offer-chip"
                    aria-pressed={x.id === o.id}
                    onClick={() => onSelect(x.id)}
                  >
                    <b>
                      {supplierOf(state, x) || 'Furnizor necompletat'}
                      {x.id === active?.id ? ' · activ' : x.active === false ? ' · inactiv' : ''}
                    </b>
                    <small>
                      {fmtPrice(x.activePrice, x)} · {x.mode === 'indexed' ? 'indexat' : 'manual'}
                    </small>
                  </button>
                ))}
              </div>
            </RelatedCard>
            <AchPricesCard
              state={state}
              product={p}
              offers={offers}
              safe={safe}
              locked={locked}
              onSelect={onSelect}
            />
            <HistoryCard state={state} o={o} />
          </>
        }
      />
    </div>
  );
}

function SupplierSection({ state, edit, safe, locked, p, o }) {
  let grams = purchasePieceGrams(state, p, { ...o, grams: null }),
    [newSupplier, setNewSupplier] = React.useState(null),
    up = (patch) => edit((s) => updatePurchaseOffer(s, o.id, patch)),
    indexed = o.mode === 'indexed';
  React.useEffect(() => setNewSupplier(null), [o.id]);
  return (
    <RecordSection id="purchase-supplier" title="Furnizorul și unitatea prețului">
      <div className="purchase-grid">
        <Field label="Furnizor">
          {newSupplier != null ? (
            <div className="rate-pair">
              <Input
                aria-label="Numele furnizorului nou"
                data-kind="company"
                autoFocus
                value={newSupplier}
                maxLength={250}
                placeholder="Denumirea furnizorului"
                onChange={(e) => setNewSupplier(e.target.value)}
              />
              <Button
                size="sm"
                disabled={!newSupplier.trim()}
                onClick={(e) => {
                  e.preventDefault();
                  let id = 'sup-' + Date.now().toString(36);
                  safe((s) => {
                    addSupplier(s, id, newSupplier);
                    updatePurchaseOffer(s, o.id, { supplierId: id });
                  }) && setNewSupplier(null);
                }}
              >
                Adaugă
              </Button>
            </div>
          ) : (
            <NativeSelect
              label="Furnizorul"
              disabled={locked}
              value={o.supplierId || ''}
              options={[
                {
                  value: '',
                  label: o.supplierName
                    ? o.supplierName + (o.ach ? ' (din Achiziții)' : ' (șters)')
                    : 'Necompletat',
                },
                ...state.suppliers.map((s) => ({ value: s.id, label: s.name })),
                { value: '__new', label: '+ Furnizor nou…' },
              ]}
              onChange={(v) => (v === '__new' ? setNewSupplier('') : up({ supplierId: v || null }))}
            />
          )}
        </Field>
        <Field label="Moneda prețului">
          <NativeSelect
            label="Moneda prețului de achiziție"
            disabled={locked}
            value={o.currency}
            options={PURCHASE_CURRENCIES}
            onChange={(v) => up({ currency: v })}
          />
        </Field>
        <Field label="Unitatea prețului">
          <NativeSelect
            label="Unitatea prețului de achiziție"
            disabled={locked}
            value={o.unit}
            options={PURCHASE_UNITS.map((u) => ({ value: u.value, label: 'pe ' + u.label }))}
            onChange={(v) => up({ unit: v })}
          />
        </Field>
        <div className="field">
          <span>Modul prețului</span>
          <div className="closure-toggle" role="group" aria-label="Modul prețului de achiziție">
            <button
              type="button"
              disabled={locked}
              aria-pressed={!indexed}
              onClick={() => edit((s) => setPurchaseMode(s, o.id, 'manual'))}
            >
              Manual
            </button>
            <button
              type="button"
              disabled={locked}
              aria-pressed={indexed}
              onClick={() => edit((s) => setPurchaseMode(s, o.id, 'indexed'))}
            >
              Indexat (materie primă)
            </button>
          </div>
        </div>
        <Field
          label="Gramaj pentru conversii"
          hint={
            grams.grams ? 'Produsul: ' + formatNumber(grams.grams, 3) + ' g/buc' : 'Produsul nu are gramaj'
          }
        >
          <UnitNumberInput
            unit="g / buc"
            label="Gramaj propriu al ofertei"
            disabled={locked}
            value={o.grams ?? null}
            placeholder={grams.grams ? 'din produs' : 'de completat'}
            onChange={(v) => up({ grams: v && v > 0 ? v : null })}
          />
        </Field>
      </div>
    </RecordSection>
  );
}

/**
 * 2.27.0 · Ca la preforme: câte bucăți vin într-o cutie, câte cutii pe palet, câți paleți într-un transport și costul
 * transportului (€, $ sau lei), dacă nu este inclus în prețul furnizorului. Se adaugă la costul de achiziție.
 */
function LogisticsSection({ state, edit, locked, p, o }) {
  let up = (patch) => edit((s) => updatePurchaseOffer(s, o.id, patch)),
    base = PURCHASE_UNITS.find((u) => u.value === o.unit)?.base || o.unit,
    unitWord = base === 'buc' ? 'bucăți' : base === 'rolă' ? 'role' : base === 'set' ? 'seturi' : 'kg',
    shipment = o.freightMode === 'shipment',
    info = null,
    error = '';
  if (shipment)
    try {
      info = purchaseInbound(state, p, o);
    } catch (e) {
      error = e.message;
    }
  let num = (field, label, unit, placeholder) => (
    <Field label={label}>
      <UnitNumberInput
        unit={unit}
        label={label}
        disabled={locked}
        value={o[field] ?? null}
        placeholder={placeholder}
        onChange={(v) => up({ [field]: v && v > 0 ? v : null })}
      />
    </Field>
  );
  return (
    <RecordSection id="purchase-logistics" title="Ambalarea și transportul de la furnizor">
      <div className="purchase-grid" data-purchase-logistics>
        <Field label="Transportul până la noi">
          <NativeSelect
            label="Transportul de la furnizor"
            disabled={locked}
            value={o.freightMode || ''}
            options={PURCHASE_FREIGHT_MODES}
            onChange={(v) =>
              up({
                freightMode: v || null,
                ...(v === 'shipment'
                  ? {
                      freightCurrency: o.freightCurrency || (o.currency === 'RON' ? 'EUR' : o.currency),
                      unitsPerBox: o.unitsPerBox ?? (base === 'buc' ? (p.boxUnits ?? null) : null),
                      boxesPerPallet: o.boxesPerPallet ?? p.boxesPerPallet ?? null,
                    }
                  : {}),
              })
            }
          />
        </Field>
        {num('unitsPerBox', 'Într-o cutie', unitWord + ' / cutie', p.boxUnits ? 'catalog: ' + p.boxUnits : '')}
        {num('boxesPerPallet', 'Cutii pe palet', 'cutii / palet', p.boxesPerPallet ? 'catalog: ' + p.boxesPerPallet : '')}
        {num('palletsPerShipment', 'Paleți într-un transport', 'paleți')}
        {shipment && (
          <Field label="Costul unui transport">
            <div className="rate-pair">
              <UnitNumberInput
                unit={currencyLabel(o.freightCurrency || 'EUR')}
                label="Costul transportului de la furnizor"
                disabled={locked}
                value={o.freight ?? null}
                onChange={(v) => up({ freight: v ?? null })}
              />
              <NativeSelect
                label="Moneda transportului"
                disabled={locked}
                value={o.freightCurrency || 'EUR'}
                options={PURCHASE_CURRENCIES}
                onChange={(v) => up({ freightCurrency: v })}
              />
            </div>
          </Field>
        )}
      </div>
      <p className="help-text" data-purchase-inbound>
        {!o.freightMode
          ? 'Alege dacă transportul este inclus în prețul furnizorului sau se plătește separat (de ex. din Turcia, pe camion). Cutiile și paleții rămân pentru evidență.'
          : !shipment
            ? 'Transportul este inclus în prețul furnizorului: nu se mai adaugă nimic.'
            : info
              ? 'Transport pe ' +
                p.unit +
                ': ' +
                formatNumber(info.perUnit, 5) +
                ' lei (' +
                formatNumber(info.freightLei, 2) +
                ' lei ÷ ' +
                formatNumber(info.shipmentUnits, 0) +
                ' ' +
                unitWord +
                ' într-un transport). Se adaugă la costul de achiziție.'
              : error}
      </p>
    </RecordSection>
  );
}

function BaseSection({ edit, safe, locked, o, ix, form, setForm }) {
  let [basePrice, setBasePrice] = React.useState(null),
    [baseNote, setBaseNote] = React.useState(''),
    indexed = o.mode === 'indexed';
  return (
    <RecordSection id="purchase-base" title="Prețul de referință (de la furnizor)">
      {o.base ? (
        <FieldGrid>
          <FieldItem
            label="Prețul furnizorului"
            hint={[when(o.base.at), o.base.note].filter(Boolean).join(' · ')}
          >
            <b>{fmtPrice(o.base.price, o)}</b>
          </FieldItem>
          <FieldItem label="Revizia">{o.base.edition || 'nesalvat încă'}</FieldItem>
          {indexed && (
            <div className="rec-field wide">
              <Field
                label={
                  'Prețul materiei prime la data prețului' + (ix.material ? ' · ' + ix.material.name : '')
                }
              >
                <UnitNumberInput
                  unit={currencyLabel(ix.material?.currency || 'EUR') + ' / kg'}
                  label="Prețul materiei prime la bază"
                  disabled={locked || !ix.material}
                  value={o.base.materialRef === ix.rule.materialRef ? o.base.materialPrice : null}
                  onChange={(v) => v != null && edit((s) => setPurchaseBaseMaterial(s, o.id, v))}
                />
              </Field>
            </div>
          )}
        </FieldGrid>
      ) : (
        <p className="help-text">
          Introdu prețul primit de la furnizor („Introdu prețul furnizorului”, sus).
        </p>
      )}
      {!locked && form === 'base' && (
        <div className="purchase-manual" data-form="base">
          <Field label={'Prețul furnizorului (' + priceUnitText(o) + ')'}>
            <UnitNumberInput
              unit={priceUnitText(o)}
              label="Prețul nou al furnizorului"
              value={basePrice}
              onChange={setBasePrice}
            />
          </Field>
          <Field label="Notă (opțional)">
            <Input
              aria-label="Nota prețului nou"
              value={baseNote}
              maxLength={300}
              placeholder="ex. oferta din 12.10"
              onChange={(e) => setBaseNote(e.target.value)}
            />
          </Field>
          <Button
            size="sm"
            disabled={!(basePrice > 0)}
            onClick={() =>
              safe((s) => setPurchaseBase(s, o.id, basePrice, baseNote.trim())) &&
              (setForm(null), setBasePrice(null), setBaseNote(''))
            }
          >
            Salvează ca preț de referință
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setForm(null)}>
            Renunță
          </Button>
          <small className="help-text">
            Devine prețul activ și noua bază de indexare, legată de prețul materiei prime de acum.
          </small>
        </div>
      )}
    </RecordSection>
  );
}

function RuleSection({ state, edit, locked, o, ix, go, onClose }) {
  let materials = React.useMemo(() => purchaseMaterials(state), [state]),
    up = (patch) => edit((s) => updatePurchaseOffer(s, o.id, patch)),
    indexed = o.mode === 'indexed',
    inherited = (k) => (ix.rule.from[k] && ix.rule.from[k] !== 'offer' ? ix.rule[k] : null);
  return (
    <RecordSection
      key={indexed ? 'i' : 'm'}
      id={'purchase-rule-' + (indexed ? 'i' : 'm')}
      title={'Regula de indexare' + (indexed ? '' : ' (folosită doar în modul indexat)')}
      defaultOpen={indexed}
    >
      <Field label="Materia primă de referință">
        <NativeSelect
          label="Materia primă de referință"
          disabled={locked}
          value={o.rule?.materialRef || ''}
          options={materialOptions(
            materials,
            inherited('materialRef')
              ? 'Din familie: ' + materialLabel(materials.find((m) => m.ref === inherited('materialRef')))
              : 'Alege materia primă',
          )}
          onChange={(v) => up({ rule: { materialRef: v || null } })}
        />
      </Field>
      <small className="purchase-from">
        Materia primă: {fromText(state, ix.rule.from.materialRef)}
        {go && ix.material && (
          <>
            {' · '}
            <button
              type="button"
              className="text-link"
              title={
                ix.material.kind === 'category'
                  ? 'Prețul se modifică în Produse → familia → Modelul de calcul'
                  : 'Prețul se modifică în Cheltuieli → Materie primă'
              }
              onClick={() => (onClose?.(), openMaterial(go, ix.material))}
            >
              prețul {materialLabel(ix.material)}
            </button>
            {' · '}
            <button
              type="button"
              className="text-link"
              onClick={() => (onClose?.(), focusTo(go, 'purchases', { materialRef: ix.material.ref }))}
            >
              toate produsele indexate după ea
            </button>
          </>
        )}
      </small>
      <div className="purchase-grid">
        <Field
          label="Coeficient de indexare"
          hint={'1 = 100% din variație · ' + fromText(state, ix.rule.from.coefficient)}
        >
          <UnitNumberInput
            unit="×"
            label="Coeficient de indexare"
            disabled={locked}
            value={o.rule?.coefficient ?? null}
            placeholder={formatNumber(ix.rule.coefficient ?? 1, 2).replace(/,00$/, '')}
            onChange={(v) => up({ rule: { coefficient: v } })}
          />
        </Field>
        <Field label="Adaos fix" hint="Se adună la prețul calculat (poate fi și negativ în formula proprie)">
          <UnitNumberInput
            unit={priceUnitText(o)}
            label="Adaos fix"
            signed
            disabled={locked}
            value={o.fixed || null}
            placeholder="0"
            onChange={(v) => up({ fixed: v ?? 0 })}
          />
        </Field>
      </div>
      <Field
        label="Formulă proprie (opțional)"
        hint={
          'Variabile: ' +
          PURCHASE_FORMULA_VARS.join(', ') +
          '. Gol = ' +
          DEFAULT_PURCHASE_FORMULA +
          ' · ' +
          fromText(state, ix.rule.from.formula)
        }
      >
        <Input
          aria-label="Formula proprie de indexare"
          disabled={locked}
          value={o.rule?.formula || ''}
          maxLength={500}
          placeholder={inherited('formula') || DEFAULT_PURCHASE_FORMULA}
          onChange={(e) => up({ rule: { formula: e.target.value || null } })}
        />
      </Field>
    </RecordSection>
  );
}

function CalcSection({ state, safe, locked, p, o, ix, unitCost, d, form, setForm }) {
  let [manual, setManual] = React.useState(null),
    [manualNote, setManualNote] = React.useState(''),
    indexed = o.mode === 'indexed',
    m = ix.material,
    sourceText = {
      base: 'prețul furnizorului (bază)',
      indexed: 'preț calculat aprobat',
      manual: 'preț manual',
    }[o.activeSource];
  React.useEffect(() => {
    form === 'manual' && manual == null && setManual(ix.computed ?? o.activePrice);
  }, [form]);
  return (
    <RecordSection id="purchase-calc" title="Calculul prețului">
      <div className="purchase-result">
        <dl>
          <dt>Preț activ</dt>
          <dd>
            {fmtPrice(o.activePrice, o)} <small>· {sourceText}</small>
            {unitCost != null && (
              <small>
                {' '}
                ={' '}
                <CalcValue id="purchase-unit-calc" explain={() => explainPurchaseUnit(state, p, true)}>
                  {formatNumber(unitCost, 4)} lei / {p.unit}
                </CalcValue>{' '}
                în calculul prețului de vânzare
              </small>
            )}
          </dd>
          <dt>Preț calculat</dt>
          <dd>
            {ix.computed != null ? (
              <>
                {fmtPrice(ix.computed, o)}
                {ix.diff != null && Math.abs(ix.diff) > 1e-9 && (
                  <small className={ix.diff > 0 ? 'purchase-up' : 'purchase-down'}>
                    {' '}
                    ({fmtSigned(ix.diff, d)} · {fmtPct(ix.pct)} față de prețul activ)
                  </small>
                )}
              </>
            ) : (
              <small>
                {indexed ? ix.error : 'Mod manual: prețul activ este prețul introdus de la furnizor.'}
              </small>
            )}
          </dd>
          {ix.computed != null && (
            <>
              <dt>Calcul</dt>
              <dd className="purchase-formula">
                {ix.rule.formula
                  ? ix.rule.formula
                  : formatNumber(o.base.price, d) +
                    ' + (' +
                    formatNumber(m.price, 3) +
                    ' − ' +
                    formatNumber(o.base.materialPrice, 3) +
                    ') ' +
                    currencyLabel(m.currency) +
                    '/kg' +
                    (m.currency !== o.currency
                      ? ' (în ' + currencyLabel(o.currency) + ': ' + fmtSigned(ix.delta, 4) + ')'
                      : '') +
                    ' × ' +
                    formatNumber(ix.kg, 4) +
                    ' kg/' +
                    unitLabel(o.unit) +
                    ' × ' +
                    formatNumber(ix.rule.coefficient, 2) +
                    (ix.rule.fixed ? ' + ' + formatNumber(ix.rule.fixed, d) : '') +
                    ' = ' +
                    formatNumber(ix.computed, d)}
              </dd>
              <dt>Materia primă</dt>
              <dd>
                {materialLabel(m)}: {fmtMaterial(o.base.materialPrice, m)} la bază → {fmtMaterial(m.price, m)}{' '}
                acum
                <small>
                  {' '}
                  ({fmtSigned(m.price - o.base.materialPrice, 3)} {currencyLabel(m.currency)}/kg)
                </small>
              </dd>
            </>
          )}
          <dt>Stare</dt>
          <dd>
            <PurchaseStatus status={ix.status} />
          </dd>
        </dl>
      </div>
      {!locked && indexed && form === 'manual' && (
        <div className="purchase-manual" data-form="manual">
          <Field label={'Preț manual (' + priceUnitText(o) + ')'}>
            <UnitNumberInput
              unit={priceUnitText(o)}
              label="Prețul manual"
              value={manual}
              onChange={setManual}
            />
          </Field>
          <Field label="Motiv (opțional)">
            <Input
              aria-label="Motivul override-ului"
              value={manualNote}
              maxLength={300}
              placeholder="ex. preț confirmat de furnizor"
              onChange={(e) => setManualNote(e.target.value)}
            />
          </Field>
          <Button
            size="sm"
            disabled={!(manual > 0)}
            onClick={() =>
              safe((s) => overridePurchasePrice(s, o.id, manual, manualNote.trim())) &&
              (setForm(null), setManual(null), setManualNote(''))
            }
          >
            Aplică prețul manual
          </Button>
          <Button size="sm" variant="ghost" onClick={() => (setForm(null), setManual(null))}>
            Renunță
          </Button>
        </div>
      )}
    </RecordSection>
  );
}

/** Istoricul prețului ca cronologie (cele mai noi sus), cu „Vezi tot istoricul”. */
function HistoryCard({ state, o }) {
  let list = o.history || [],
    mats = purchaseMaterials(state),
    mat = (ref) => mats.find((m) => m.ref === ref),
    d = priceDecimals(o.unit),
    p = (v) => (v == null ? '—' : formatNumber(v, d)),
    items = list.map((h) => {
      let m = mat(h.materialRef),
        diff =
          h.kind === 'manual' && h.computed != null
            ? h.manual - h.computed
            : h.kind === 'base' && h.computed != null
              ? h.basePrice - h.computed
              : null,
        lines = [];
      h.kind === 'base' && lines.push('preț furnizor ' + p(h.basePrice));
      h.kind === 'manual' && lines.push('preț manual ' + p(h.manual));
      (h.kind === 'accept' || h.kind === 'revert') &&
        lines.push(
          p(h.basePrice) +
            ' + Δ MP ' +
            fmtSigned(h.delta, 4) +
            ' × ' +
            formatNumber(h.kg ?? 0, 4) +
            ' kg × ' +
            formatNumber(h.coefficient ?? 1, 2) +
            (h.fixed ? ' + ' + p(h.fixed) : '') +
            (h.formula ? ' · formula: ' + h.formula : ''),
        );
      diff != null &&
        lines.push(
          'față de calculat: ' +
            fmtSigned(diff, d) +
            ' (' +
            fmtPct(h.computed ? diff / h.computed : null) +
            ')',
        );
      h.kind === 'rule' &&
        lines.push(
          [
            h.materialRef ? 'materie: ' + (m ? materialLabel(m) : h.materialRef) : 'materie: din familie',
            'coef.: ' + (h.coefficient != null ? formatNumber(h.coefficient, 2) : 'din familie'),
            h.formula ? 'formula: ' + h.formula : '',
            h.fixed ? 'fix: ' + p(h.fixed) : '',
            h.grams ? 'gramaj: ' + formatNumber(h.grams, 3) + ' g' : '',
          ]
            .filter(Boolean)
            .join(' · '),
        );
      let mp =
        h.materialPrice != null
          ? 'MP ' +
            fmtMaterial(h.materialPrice, m) +
            (h.baseMaterialPrice != null ? ' (bază ' + fmtMaterial(h.baseMaterialPrice, m) + ')' : '')
          : h.baseMaterialPrice != null
            ? 'MP ' + fmtMaterial(h.baseMaterialPrice, m)
            : '';
      return {
        id: h.id,
        ...(KIND_LOOK[h.kind] || {}),
        title: KIND[h.kind] || h.kind,
        meta: when(h.at),
        sub: [h.edition ? shortEdition(h.edition) : 'nesalvat încă', h.byName].filter(Boolean).join(' · '),
        body: (
          <>
            {(h.active != null || h.computed != null) && (
              <span className="purchase-tl-values">
                {h.active != null && (
                  <>
                    activ <b>{p(h.active)}</b>
                    {h.activeBefore != null && h.activeBefore !== h.active && <> (era {p(h.activeBefore)})</>}
                  </>
                )}
                {h.computed != null && <> · calculat {p(h.computed)}</>}
              </span>
            )}
            {lines.map((l, i) => (
              <small key={i}>{l}</small>
            ))}
            {mp && <small>{mp}</small>}
            {h.note && <small>„{h.note}”</small>}
          </>
        ),
      };
    });
  return (
    <RelatedCard
      icon={RotateCcwClockIcon}
      tone="slate"
      title={'Istoricul prețului (' + priceUnitText(o) + ')'}
      count={list.length}
      empty="Nicio operație încă."
      className="purchase-history-card"
    >
      <Timeline items={items} limit={6} />
    </RelatedCard>
  );
}

/** Blocul din fișa produsului: rezumatul costului de achiziție și dialogul complet. */
export function PurchaseBlock({ state, edit, locked, p, go }) {
  let [open, setOpen] = React.useState(false);
  return (
    <>
      <PurchaseSummary state={state} p={p} locked={locked} onOpen={() => setOpen(true)} />
      <PurchaseDialog
        state={state}
        edit={edit}
        locked={locked}
        productId={open ? p.id : null}
        go={go}
        productLink={false}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

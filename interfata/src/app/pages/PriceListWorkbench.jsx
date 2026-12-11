import * as React from 'react';
import './clients/clients.css';
import { EyeIcon, SaveIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import {
  ACC_PREFIX,
  familyNames,
  formatLei,
  formatNumber,
  segmentNames,
  subcategoryLists,
} from '../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { formatVolume } from '../engine/formula';
import {
  compareOldPrice,
  filterProducts,
  hasWeightVariants,
  isUsualProduct,
  offerableProducts,
  productBaseName,
} from '../engine/pricing';
import {
  CLOSURE_FAMILIES,
  closureStandardKey,
  fitsStandard,
  standardKey,
  standardLabel,
} from '../engine/closures';

// Filetul unui produs: la flacoane din gât, la închideri din standardul lor. Filtrul „Filete” arată și
// închiderile compatibile (capace pe același standard, mânere pe același diametru).
var threadKey = (p) => (CLOSURE_FAMILIES.includes(p.family) ? closureStandardKey(p) : standardKey(p.neck)),
  threadMatches = (p, keys) =>
    keys.includes(threadKey(p)) ||
    (CLOSURE_FAMILIES.includes(p.family) && keys.some((k) => fitsStandard(p, k)));
import {
  Field,
  Input,
  MultiSelectFilter,
  NativeSelect,
  Textarea,
  UnitNumberInput,
  foldSearchText,
} from '../components/ui/form-controls';
import { flexCheckPublic } from '../engine/flex';
import { ClientPicker } from './clients/ClientsPage';
import { PencilIcon, PlusIcon, Trash2Icon } from '../icons';
import { NegotiationDialog } from '../components/NegotiationDialog';
import { focusTo } from '../lib/focus';

/** Verificarea minimului pentru un rând flexibil, în unitatea și cantitatea alese. */
var rowCheck = (p, q) => (p.flex && !p.flex.error ? flexCheckPublic(p.flex, p.unit, q) : null);

export function PriceListWorkbench(e) {
  let t = e.kind === 'general',
    [n, r] = React.useState(
      Object.keys(e.basket).length
        ? [...new Set(e.products.filter((t) => t.id in e.basket).map((e) => e.family))]
        : ['pet', 'jars'],
    ),
    [i, a] = React.useState(''),
    [o, s] = React.useState([]),
    [c, l] = React.useState([]),
    [u, d] = React.useState([]),
    // 2.19.0: subcategoriile (familie:subcategorie; „familie:” = fără subcategorie).
    [subs, setSubs] = React.useState([]),
    [f, p] = React.useState([e.ctx.segment]),
    [m, h] = React.useState(false),
    [g, v] = React.useState(false),
    [y, b] = React.useState(false),
    [x, S] = React.useState(!!e.commercial.deliveryCity),
    [negTarget, setNegTarget] = React.useState(null);
  // Lista generală pentru un client: categoria bifată devine categoria din fișa clientului.
  React.useEffect(() => {
    t && e.client?.segment && p([e.client.segment]);
  }, [e.client?.id]);
  React.useEffect(() => {
    if (e.ctx.locality) {
      let t = e.localities.find((t) => t.id === e.ctx.locality);
      (t && !e.commercial.deliveryCity && e.updateCommercial('deliveryCity', t.name),
        e.setCtx((e) => ({
          ...e,
          locality: '',
        })));
    }
  }, [e.ctx.locality]);
  let live = React.useRef(e);
  live.current = { ...e, openNegotiation: (n) => setNegTarget(n) };
  let rowActions = React.useMemo(
    () => ({
      toggle: (id, checked) => {
        let p = live.current;
        checked
          ? p.setBasket((b) => ({
              ...b,
              [id]: p.ctx.quantity ?? 1e3,
            }))
          : p.setBasket((b) => {
              let next = {
                ...b,
              };
              return (delete next[id], next);
            });
      },
      pack: (id, value) =>
        live.current.setPacks((b) => ({
          ...b,
          [id]: value,
        })),
      accessory: (id, value) =>
        live.current.setPacks((b) => {
          let next = { ...b };
          return (value ? (next[ACC_PREFIX + id] = value) : delete next[ACC_PREFIX + id], next);
        }),
      unit: (id, value) => (
        live.current.setUnits((b) => ({
          ...b,
          [id]: value,
        })),
        // Prețul negociat e pe unitate: la schimbarea unității se renegociază.
        live.current.setNegotiated?.((b) => {
          let next = { ...b };
          return (delete next[id], next);
        })
      ),
      negotiate: (n) => live.current.openNegotiation?.(n),
      reference: (id, value) =>
        live.current.setBasket((b) => ({
          ...b,
          [id]: value ?? 0,
        })),
      editFlex: (id) => live.current.onEditFlex?.(id),
      removeFlex: (id) => live.current.onRemoveFlex?.(id),
      addRecipe: (product, recipeId) => live.current.onAddRecipe?.(product, recipeId),
    }),
    [],
  );
  // Rețetele active, pe familie flexibilă (listă stabilă, ca rândurile să nu se redeseneze inutil).
  let recipesFor = React.useMemo(() => {
    let cache = new Map();
    return (fid) => (
      cache.has(fid) ||
        cache.set(
          fid,
          (e.recipes || []).filter(
            (r) =>
              (!r.sections?.length || r.sections.includes('film')) &&
              (!r.families?.length || r.families.includes(fid)),
          ),
        ),
      cache.get(fid)
    );
  }, [e.recipes]);
  // Filtrările grele (normalizare, sortare) se refac doar când se schimbă datele de care depind.
  let byId = React.useMemo(() => new Map(e.products.map((p) => [p.id, p])), [e.products]),
    C = React.useMemo(() => filterProducts(e.products, n, !t), [e.products, n, t]),
    folded = React.useMemo(
      () => new Map(C.map((p) => [p.id, foldSearchText(`${p.name} ${p.neck} ${p.grams ?? ''}`)])),
      [C],
    ),
    w = React.useMemo(() => {
      let q = foldSearchText(i);
      return C.filter(
        (e) =>
          (!o.length || t || o.includes(String(e.volumeMl))) &&
          (!c.length || t || threadMatches(e, c)) &&
          (!u.length || t || u.includes(String(e.grams))) &&
          (!subs.length || t || subs.includes(e.family + ':' + (e.subcategoryId || ''))) &&
          folded.get(e.id).includes(q),
      );
    }, [C, folded, o, c, u, t, i, subs]),
    usualOffer = React.useMemo(
      () => offerableProducts(filterProducts(e.products, n, false), e.isAdmin),
      [e.products, n, e.isAdmin],
    ),
    T = React.useMemo(
      () => Object.fromEntries(usualOffer.map((t) => [t.id, e.basket[t.id] ?? e.ctx.quantity ?? 1e3])),
      [usualOffer, e.basket, e.ctx.quantity],
    ),
    E = t ? T : e.basket,
    D = React.useMemo(() => {
      let list =
        e.step === 2
          ? Object.keys(E)
              .map((t) => byId.get(t))
              .filter(Boolean)
          : w;
      // Reperele configurate stau mereu primele, în ambele vederi.
      let cfg = t ? [] : e.products.filter((p) => p.configured);
      return cfg.length ? [...cfg, ...list.filter((p) => !p.configured)] : list;
    }, [e.step, E, byId, w, e.products, t]),
    O = Object.entries(E).map(([t, n]) => ({
      id: t,
      quantity: n,
      item: byId.get(t),
    })),
    ee = t ? f : [e.ctx.segment],
    // Preț negociat: agentul cu drept de negociere, o singură categorie, client din fișe.
    canNegotiate = !!e.canNegotiate && ee.length === 1 && !!e.client,
    negotiatedCount = Object.keys(e.negotiated || {}).filter((k) => k in E).length,
    belowMin = O.filter((x) => x.item && rowCheck(x.item, x.quantity)?.ok === false),
    te =
      belowMin.length > 0 ||
      O.some(
        (e) =>
          !e.item?.price.ok ||
          !Number.isFinite(e.quantity) ||
          e.quantity <= 0 ||
          (e.item.unit !== 'kg' && !Number.isInteger(e.quantity)),
      ),
    k = e.locked && e.data.edition.id !== e.data.activeId && !e.historicalConfirmed,
    // 2.14.0: fiecare listă emisă are clientul din Clienți, verificat la ANAF și cu adresa de livrare completă.
    noClient = !e.client,
    clientIssues = e.client?.offerIssues || [],
    ready =
      O.length > 0 && O.length <= 500 && !te && !e.busy && !e.dirty && !k && !!ee.length && !!e.title.trim(),
    clientOk = !noClient && !clientIssues.length,
    // 2.26.0: administratorul previzualizează fără client (verificări); emiterea listei cere clientul (agenții).
    A = ready && (e.isAdmin || clientOk),
    j = ready && clientOk && e.locked,
    adminNoClient = e.isAdmin && noClient && O.length > 0,
    M = `${O.length} produse · ${ee.length} ${ee.length === 1 ? 'listă' : 'liste'}`,
    N = (t, n) => {
      let r = n ? [...f, t] : f.filter((e) => e !== t);
      (p(r),
        !r.includes(e.ctx.segment) &&
          r.length &&
          e.setCtx((e) => ({
            ...e,
            segment: r[0],
          })));
    },
    P = (t) => {
      (e.setKind(t ? 'general' : 'custom'),
        e.setSpecial(!t),
        e.setStep(1),
        s([]),
        l([]),
        d([]),
        setSubs([]),
        t && p([e.ctx.segment]));
    },
    F = (t) =>
      e.setBasket((e) => {
        let n = {
          ...e,
        };
        return (delete n[t], n);
      }),
    ne = (t) => {
      let n = e.localities.filter(
        (n) =>
          foldSearchText(n.name) === foldSearchText(t) ||
          foldSearchText(n.name + ' · ' + (e.data.counties.find((e) => e.id === n.countyId)?.name || '')) ===
            foldSearchText(t),
      );
      n.length === 1
        ? (e.updateCommercial('deliveryCity', n[0].name),
          e.setCtx((e) => ({
            ...e,
            county: n[0].countyId,
            locality: '',
          })))
        : e.updateCommercial('deliveryCity', t);
    },
    re = offerableProducts(w, e.isAdmin),
    ie = [...new Set(C.map((e) => e.volumeMl).filter((e) => e != null))]
      .sort((e, t) => e - t)
      .map((e) => ({
        value: String(e),
        label: formatVolume(e),
      })),
    // 2.19.0: subcategoriile familiilor din listă (doar cele care au subcategorii).
    subOptions = [...new Set(C.map((x) => x.family))]
      .filter((f) => subcategoryLists[f]?.length)
      .flatMap((f) => [
        ...subcategoryLists[f].map((x) => ({
          value: f + ':' + x.id,
          label: familyNames[f] + ' · ' + x.name,
        })),
        ...(C.some((x) => x.family === f && !x.subcategoryId)
          ? [{ value: f + ':', label: familyNames[f] + ' · fără subcategorie' }]
          : []),
      ]),
    ae = [...new Set(C.map(threadKey).filter(Boolean))].sort().map((e) => ({
      value: e,
      label: standardLabel(e),
    })),
    I = [
      ...new Set(
        C.filter((e) => !o.length || o.includes(String(e.volumeMl)))
          .map((e) => e.grams)
          .filter((e) => e != null),
      ),
    ]
      .sort((e, t) => e - t)
      .map((e) => ({
        value: String(e),
        label: formatNumber(e, 2) + ' g',
      })),
    L = (t) => {
      let n = e.sources?.[t.id];
      if (!n || n.offerUnit !== t.unit) return '—';
      let r = compareOldPrice(
        {
          unit: t.unit,
          oldPrice: n.price,
          oldCurrency: n.currency,
          oldUnit: n.unit,
          oldVatMode: n.vatMode,
          oldVatRate: n.vatRate,
          sourceUnitsPerOfferUnit: n.unitsPerOfferUnit,
        },
        t.price.net || 0,
        e.data.fx,
      );
      return r.oldNet == null ? 'Necomparabil' : formatLei(r.oldNet);
    };
  // 2.26.0 · Administratorul, lista generală cu mai multe categorii bifate: câte o coloană de preț pentru fiecare
  // categorie, una lângă alta (se recalculează pe loc la schimbarea județului sau a transportului).
  let segCols =
    e.isAdmin && t && e.segmentPrices && f.length > 1
      ? Object.keys(segmentNames).filter((s) => f.includes(s))
      : null;
  let segMap = React.useMemo(
    () =>
      segCols
        ? e.segmentPrices(
            D.map((p) => p.id),
            segCols,
          )
        : null,
    [segCols?.join(','), e.segmentPrices, D],
  );
  return (
    <div className={'offer-flow price-list-flow offer-workbench' + (g ? ' expanded' : '')}>
      <div className="workbench-mode">
        <div role="group" aria-label="Mod de ofertare">
          <Button
            size="sm"
            variant={t ? 'default' : 'outline'}
            aria-pressed={t}
            disabled={!!e.clientFile}
            title={
              e.clientFile
                ? 'Clientul are deja oferte: lucrezi pe revizia ultimei oferte. Adaugă produse din catalog.'
                : undefined
            }
            onClick={() => P(true)}
          >
            Simplu · listă generală
          </Button>
          <Button size="sm" variant={t ? 'outline' : 'default'} aria-pressed={!t} onClick={() => P(false)}>
            Avansat · selecție
          </Button>
        </div>
        <span>{e.data.edition.name}</span>
        <Button size="sm" variant="ghost" aria-pressed={g} onClick={() => v((e) => !e)}>
          {g ? 'Restrânge lista' : 'Extinde lista'}
        </Button>
      </div>
      {e.clientFile && (
        <div className="client-file-banner" role="status">
          <b>Dosarul clientului {e.clientFile.client}</b>
          <span>
            Revizia {(e.clientFile.revision || 1) + 1} a ofertei {e.clientFile.number}
            {e.clientFile.date ? ' din ' + new Date(e.clientFile.date).toLocaleDateString('ro-RO') : ''}
            {e.clientFile.author ? ' (' + e.clientFile.author + ')' : ''}
            {e.clientFile.count > 1 ? ' · ' + e.clientFile.count + ' oferte în dosar' : ''}. Produsele
            ofertate atunci sunt bifate; adaugă produsele noi sau debifează ce nu mai trebuie.
          </span>
        </div>
      )}
      <section className="flow-stage panel">
        <div className="workbench-conditions">
          <Field label="Județ">
            <NativeSelect
              label="Județul listei"
              value={e.ctx.county}
              onChange={(t) => {
                (e.setCtx((e) => ({
                  ...e,
                  county: t,
                  locality: '',
                })),
                  e.updateCommercial('deliveryCity', ''));
              }}
              options={e.data.counties.map((e) => ({
                value: e.id,
                label: e.name,
              }))}
            />
          </Field>
          <Field label="Transport">
            <NativeSelect
              label="Transportul listei"
              value={e.ctx.delivery}
              onChange={(t) =>
                e.setCtx((e) => ({
                  ...e,
                  delivery: t,
                }))
              }
              options={[
                {
                  value: 'tir',
                  label: 'TIR · inclus',
                },
                {
                  value: 'truck',
                  label: 'Camion · inclus',
                },
                {
                  value: 'exw',
                  label: 'Ridicare din fabrică',
                },
                {
                  value: 'pallex',
                  label: 'Pallex · inclus',
                },
              ]}
            />
          </Field>
          <MultiSelectFilter
            label="Familii"
            values={n}
            onChange={(e) => {
              (r(e), s([]), l([]), d([]), setSubs([]));
            }}
            emptyLabel="Niciuna"
            options={Object.entries(familyNames).map(([e, t]) => ({
              value: e,
              label: t,
            }))}
          />
          <Field label="Client">
            <ClientPicker
              clients={e.data.clients || []}
              value={e.client?.id || null}
              onChange={(c) => e.onSelectClient?.(c)}
              onCreate={() => e.onCreateClient?.()}
            />
          </Field>
          {!t && (
            <Field label="Categorie internă">
              <NativeSelect
                label="Categoria clientului"
                value={e.ctx.segment}
                onChange={(t) =>
                  e.setCtx((e) => ({
                    ...e,
                    segment: t,
                  }))
                }
                options={Object.entries(segmentNames).map(([e, t]) => ({
                  value: e,
                  label: t,
                }))}
              />
            </Field>
          )}
          <Button size="sm" variant={y ? 'secondary' : 'outline'} onClick={() => b((e) => !e)}>
            Detalii și valabilitate
          </Button>
        </div>
        {t && (
          <div className="workbench-segments" role="group" aria-label="Categoriile listelor">
            {Object.entries(segmentNames).map(([e, t]) => (
              <label key={e} className={f.includes(e) ? 'selected' : ''}>
                <input type="checkbox" checked={f.includes(e)} onChange={(t) => N(e, t.target.checked)} />
                {t}
              </label>
            ))}
            <small>Câte un PDF pentru fiecare categorie bifată.</small>
          </div>
        )}
        {y && (
          <div className="workbench-details">
            <div className="form-grid">
              <Field label="Titlul listei">
                <Input value={e.title} onChange={(t) => e.setTitle(t.target.value)} maxLength={250} />
              </Field>
              <Field label="Valabilitate internă" hint="Nu apare în documentul pentru client.">
                <Input
                  aria-label="Valabilitatea listei"
                  type="date"
                  value={e.validUntil}
                  onChange={(t) => e.setValidUntil(t.target.value)}
                />
              </Field>
              <Field label="Cantitate de referință">
                <UnitNumberInput
                  label="Cantitate de referință inițială"
                  unit="în UM a produsului"
                  value={e.ctx.quantity ?? 1e3}
                  onChange={(t) =>
                    e.setCtx((e) => ({
                      ...e,
                      quantity: t ?? 0,
                    }))
                  }
                />
              </Field>
            </div>
            <div className="flow-options">
              <label>
                <input
                  type="checkbox"
                  checked={x}
                  onChange={(t) => {
                    (S(t.target.checked), t.target.checked || e.updateCommercial('deliveryCity', ''));
                  }}
                />
                Adaugă localitatea
              </label>
              <small>
                Transportul se calculează după județ. Localitățile recunoscute completează județul automat.
              </small>
            </div>
            <div className="form-grid">
              {x && (
                <Field label="Localitate">
                  <Input
                    aria-label="Localitatea de livrare"
                    list="offer-localities"
                    value={e.commercial.deliveryCity}
                    onChange={(e) => ne(e.target.value)}
                    maxLength={250}
                  />
                </Field>
              )}
              {e.ctx.delivery !== 'exw' && (
                <Field label="Adresă de livrare (opțional)">
                  <Input
                    value={e.commercial.deliveryAddress}
                    onChange={(t) => e.updateCommercial('deliveryAddress', t.target.value)}
                    maxLength={500}
                  />
                </Field>
              )}
              <Field label="Contact / în atenția">
                <Input
                  value={e.commercial.customerContact}
                  onChange={(t) => e.updateCommercial('customerContact', t.target.value)}
                  maxLength={250}
                />
              </Field>
              <Field label="Plată">
                <Input
                  value={e.commercial.paymentTerms}
                  onChange={(t) => e.updateCommercial('paymentTerms', t.target.value)}
                  maxLength={500}
                />
              </Field>
              <Field label="Termen de livrare">
                <Input
                  value={e.commercial.deliveryTime}
                  onChange={(t) => e.updateCommercial('deliveryTime', t.target.value)}
                  maxLength={500}
                />
              </Field>
              <Field label="Condiții de comandă">
                <Textarea
                  value={e.commercial.orderConditions}
                  onChange={(t) => e.updateCommercial('orderConditions', t.target.value)}
                  maxLength={1e3}
                />
              </Field>
              <Field label="Observații">
                <Textarea value={e.notes} onChange={(t) => e.setNotes(t.target.value)} maxLength={3e3} />
              </Field>
            </div>
            {!t && e.customer && (
              <div className="client-offer-history">
                {e.data.quotes
                  .filter((t) => foldSearchText(t.customer || '') === foldSearchText(e.customer))
                  .slice(0, 5)
                  .map((t) => (
                    <Button key={t.id} size="sm" variant="outline" onClick={() => e.onReoffer?.(t.id)}>
                      {'Reofertează '}
                      {t.number}
                    </Button>
                  ))}
              </div>
            )}
          </div>
        )}
        <datalist id="offer-localities">
          {e.localities.map((t) => (
            <option
              key={t.id}
              value={t.name + ' · ' + (e.data.counties.find((e) => e.id === t.countyId)?.name || '')}
            />
          ))}
        </datalist>
        <div className="workbench-filters">
          <Input
            aria-label="Caută în lista de prețuri"
            placeholder="Caută produs, volum, filet, gramaj…"
            value={i}
            onChange={(e) => a(e.target.value)}
          />
          {!t && (
            <>
              <MultiSelectFilter
                label="Volume"
                values={o}
                onChange={(e) => {
                  (s(e), d([]));
                }}
                options={ie}
              />
              <MultiSelectFilter label="Filete" values={c} onChange={l} options={ae} />
              <MultiSelectFilter label="Gramaje" values={u} onChange={d} options={I} />
              {subOptions.length > 0 && (
                <MultiSelectFilter
                  label="Subcategorii"
                  values={subs}
                  onChange={setSubs}
                  names
                  options={subOptions}
                />
              )}
              <Button
                size="sm"
                variant="outline"
                disabled={!re.length}
                onClick={() =>
                  e.setBasket((t) => ({
                    ...t,
                    ...Object.fromEntries(re.map((n) => [n.id, t[n.id] ?? e.ctx.quantity ?? 1e3])),
                  }))
                }
              >
                Bifează rezultatele ({re.length})
              </Button>
            </>
          )}
          {!t && e.flexCatalog && (
            <Button size="sm" variant="outline" onClick={() => e.onAddFlex?.()}>
              <PlusIcon size={14} />
              Reper flexibil configurat
            </Button>
          )}
          <label>
            <input type="checkbox" checked={m} onChange={(e) => h(e.target.checked)} />
            Referințe cantitative
          </label>
        </div>
        <div className="workbench-counts">
          <span>
            {t
              ? `${C.length} produse uzuale din familiile alese`
              : `${w.length} variante compatibile · ${O.length} selectate`}
          </span>
          {t && <small>Lista generală include automat produsele uzuale disponibile.</small>}
          {!t && (
            <>
              <Button size="sm" variant="ghost" onClick={() => e.setStep(e.step === 2 ? 1 : 2)}>
                {e.step === 2 ? 'Arată catalogul' : 'Doar selecția'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => e.setBasket({})}>
                Golește selecția
              </Button>
            </>
          )}
        </div>
        <Table className="flow-product-table">
          <TableHeader>
            <TableRow>
              <TableHead />
              <TableHead>Produs / filet / gramaj</TableHead>
              <TableHead>Ambalare</TableHead>
              {m && <TableHead>Referință de calcul</TableHead>}
              {!t && Object.keys(e.sources || {}).length > 0 && <TableHead>Anterior · fără TVA</TableHead>}
              {segCols ? (
                segCols.map((s) => (
                  <TableHead key={s} className="num seg-col" data-seg-col={s}>
                    {segmentNames[s]}
                    <small className="cell-small">{s === 'retail' ? 'TVA inclus' : 'fără TVA'}</small>
                  </TableHead>
                ))
              ) : (
                <TableHead className="num">
                  Preț unitar
                  {t && f.length > 1 ? (
                    <NativeSelect
                      label="Prețuri afișate pentru"
                      value={e.ctx.segment}
                      onChange={(t) =>
                        e.setCtx((e) => ({
                          ...e,
                          segment: t,
                        }))
                      }
                      options={f.map((e) => ({
                        value: e,
                        label: segmentNames[e],
                      }))}
                    />
                  ) : (
                    <small className="cell-small">{segmentNames[e.ctx.segment]}</small>
                  )}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {D.map((n) => (
              <CatalogRow
                key={n.id}
                product={n}
                selected={n.id in E}
                general={t}
                isAdmin={e.isAdmin}
                showReference={m}
                reference={E[n.id] ?? e.ctx.quantity ?? 1e3}
                pack={e.packs[n.id] ?? e.ctx.packaging ?? n.packaging ?? 'bag'}
                accessory={e.packs[ACC_PREFIX + n.id] || ''}
                source={!t && Object.keys(e.sources || {}).length > 0 ? L(n) : null}
                recipes={
                  !t && n.flex && !n.configured && !n.flex.priceFrom ? recipesFor(n.flex.familyId) : null
                }
                retail={e.ctx.segment === 'retail'}
                segment={e.ctx.segment}
                segPrices={segCols ? segCols.map((s) => [s, segMap?.get(n.id)?.[s] || null]) : null}
                negotiated={n.id in E ? e.negotiated?.[n.id] : undefined}
                canNegotiate={canNegotiate && n.id in E}
                actions={rowActions}
              />
            ))}
          </TableBody>
        </Table>
        {!D.length && (
          <p className="panel-pad muted">
            Nu există produse pentru selecția curentă. Alege familiile sau modifică filtrele.
          </p>
        )}
        {clientIssues.length > 0 && (
          <p className="workbench-warning" data-client-issues>
            {'Clientul ' + e.client.name + ' nu poate primi oferte: ' + clientIssues.join('; ') + '. '}
            <button type="button" className="text-link" onClick={() => e.onOpenClient?.(e.client)}>
              Completează fișa clientului
            </button>
          </p>
        )}
        {(te || e.dirty || k || O.length > 500 || !ee.length || (noClient && O.length > 0 && !e.isAdmin)) && (
          <p className="workbench-warning">
            {ee.length
              ? noClient && !te && !e.dirty && !k
                ? 'Alege clientul din Clienți (sau adaugă-l cu „Client nou”, verificat la ANAF). Fiecare listă emisă trebuie să aibă clientul.'
                : belowMin.length
                  ? 'Sub minimul de fabricație: ' +
                    belowMin.map((x) => x.item.name).join(', ') +
                    '. Mărește cantitatea (minimul se verifică în unitatea indicată la rând).'
                  : e.dirty
                    ? 'Salvează politica înainte de ofertare.'
                    : k
                      ? 'Confirmă folosirea ediției istorice.'
                      : O.length > 500
                        ? 'Selectează cel mult 500 de produse.'
                        : 'Verifică produsele indisponibile și cantitățile de referință.'
              : 'Bifează cel puțin o categorie de client.'}
          </p>
        )}
        {adminNoClient && !te && !e.dirty && !k && !!ee.length && (
          <p className="workbench-note" data-admin-preview>
            Previzualizare fără client: prețurile, fișa de calcul și PDF-ul se pot verifica. Lista se emite
            doar pentru un client (de exemplu de un coleg din vânzări).
          </p>
        )}
        {negotiatedCount > 0 && ee.length > 1 && (
          <p className="workbench-warning">
            Prețurile negociate se aplică doar unei liste cu o singură categorie de client: la generarea în
            lot rămân prețurile de listă.
          </p>
        )}
        <NegotiationDialog
          target={negTarget}
          current={negTarget ? e.negotiated?.[negTarget.id] : null}
          check={(id) => e.checkNegotiation(ee, E, id)}
          onClose={() => setNegTarget(null)}
          onClear={() => (
            e.setNegotiated((b) => {
              let next = { ...b };
              return (delete next[negTarget.id], next);
            }),
            setNegTarget(null)
          )}
          onSave={(v) => (e.setNegotiated((b) => ({ ...b, [negTarget.id]: v })), setNegTarget(null))}
        />
        <div className="flow-actions">
          <b>{M}</b>
          {negotiatedCount > 0 && (
            <span className="chip amber" title="Poziții cu preț sub politica comercială">
              {negotiatedCount} {negotiatedCount === 1 ? 'preț negociat' : 'prețuri negociate'}
            </span>
          )}
          <small>
            {'Prețuri unitare · valabilitate internă până la '}
            {/^\d{4}-\d{2}-\d{2}$/.test(e.validUntil || '')
              ? e.validUntil.split('-').reverse().join('.')
              : e.validUntil}
          </small>
          <Button variant="outline" disabled={!A} onClick={() => e.preview(ee, E)}>
            <EyeIcon size={15} />
            Previzualizare
          </Button>
          <Button disabled={!j} onClick={() => e.save(ee, E)}>
            <SaveIcon size={15} />
            {e.busy
              ? 'Se pregătesc listele…'
              : ee.length > 1
                ? 'Generează ' + ee.length + ' liste'
                : 'Generează lista'}
          </Button>
        </div>
      </section>
    </div>
  );
}

// Un rând din listă. Se redesenează doar când i se schimbă propriile date (produs, bifă, ambalare, referință),
// nu la fiecare modificare din restul paginii.
/** Cantitatea unui rând flexibil, cu echivalentul în kg / bucăți și minimul de fabricație. */
function FlexQuantity({ n, reference, actions }) {
  let c = rowCheck(n, reference);
  return (
    <div className="flex-row-qty">
      <UnitNumberInput
        label={'Cantitate ' + n.name}
        unit={n.unit}
        value={reference}
        onChange={(value) => actions.reference(n.id, value)}
      />
      {c && (
        <small className={'flex-row-info' + (c.ok ? '' : ' warn')}>
          {'≈ '}
          {formatNumber(c.kg, 1)}
          {' kg'}
          {c.pieces != null ? ' · ' + formatNumber(Math.floor(c.pieces + 1e-6), 0) + ' buc' : ''}
          {c.ok ? '' : ' · minim ' + formatNumber(c.minInUnit, 0) + ' ' + n.unit}
        </small>
      )}
      {n.flex.minimumText && <small className="flex-row-info">{n.flex.minimumText}</small>}
      {n.segmentUsed && n.segmentUsed !== 'retail' && n.segmentUsed !== 'distributor' && (
        <small className="flex-row-info">Încadrare internă: {segmentNames[n.segmentUsed]}</small>
      )}
    </div>
  );
}

const CatalogRow = React.memo(function CatalogRow({
  product: n,
  selected: r,
  general: t,
  isAdmin,
  showReference,
  reference,
  pack,
  accessory,
  source,
  retail,
  segment,
  segPrices,
  actions,
  recipes,
  negotiated,
  canNegotiate,
}) {
  let otherRecipes = recipes?.filter((x) => x.id !== n.flex?.recipeId) || [];
  return (
    <TableRow data-selected={r} data-product-id={n.id}>
      <TableCell>
        <input
          type="checkbox"
          aria-label={'Include ' + n.name + ' ' + n.neck + ' ' + n.grams + ' g'}
          checked={r}
          disabled={t || (!r && !n.price.ok)}
          onChange={(e) => actions.toggle(n.id, e.target.checked)}
        />
      </TableCell>
      <TableCell>
        <b>{productBaseName(n)}</b>
        {hasWeightVariants(n) && (
          <span className={'pet-mode-badge ' + (isUsualProduct(n) ? 'usual' : 'special')}>
            {isUsualProduct(n) ? 'Uzual' : 'Special'}
          </span>
        )}
        {n.configured && <span className="chip blue">{n.recipeLine ? 'Altă rețetă' : 'Configurat'}</span>}
        {n.flex && !n.flex.error ? (
          <small className="cell-small">
            {n.flex.familyName}
            {' · '}
            {n.flex.spec}
          </small>
        ) : (
          <small className="cell-small">
            {n.neck}
            {n.grams == null ? '' : ' · ' + formatNumber(n.grams, n.grams % 1 ? 2 : 0) + ' g'}
          </small>
        )}
        {otherRecipes.length > 0 && (
          <div className="flex-row-recipe">
            <NativeSelect
              label={'Altă rețetă pentru ' + n.name}
              value=""
              options={[
                { value: '', label: '+ ofertează și pe altă rețetă…' },
                ...otherRecipes.map((x) => ({ value: x.id, label: x.name })),
              ]}
              onChange={(v) => v && actions.addRecipe(n, v)}
            />
          </div>
        )}
        {n.configured && (
          <span className="row-actions-inline">
            {!n.recipeLine && (
              <button className="text-link" onClick={() => actions.editFlex(n.id)}>
                <PencilIcon size={12} /> Modifică
              </button>
            )}
            <button className="text-link" onClick={() => actions.removeFlex(n.id)}>
              <Trash2Icon size={12} /> Elimină
            </button>
          </span>
        )}
        {n.change === 'updated' && <span className="chip amber">Preț actualizat</span>}
      </TableCell>
      <TableCell>
        {n.packagingOptions?.length ? (
          <NativeSelect
            label={'Ambalare ' + n.name + ' ' + n.neck + ' ' + n.grams}
            value={pack}
            onChange={(value) => actions.pack(n.id, value)}
            options={n.packagingOptions}
          />
        ) : n.flex ? null : (
          n.packagingLabel || 'Conform produsului'
        )}
        {retail && n.accessoryOptions?.length > 0 && (
          // 2.16.0: persoane fizice — flaconul are mereu o închidere: capacul implicit sau alta din Injecție.
          <NativeSelect
            label={'Închiderea pentru ' + n.name + ' ' + n.neck + ' ' + n.grams}
            value={accessory || ''}
            onChange={(value) => actions.accessory(n.id, value)}
            options={[
              {
                value: '',
                label:
                  'Capac implicit' +
                  (!accessory && n.accessory
                    ? ': ' + (n.accessoryOptions.find((o) => o.value === n.accessory)?.label || '')
                    : ''),
              },
              ...n.accessoryOptions,
            ]}
          />
        )}
        {!t && n.unitOptions?.length > 1 && (
          <NativeSelect
            label={'Unitatea listei ' + n.name}
            value={n.unit}
            onChange={(value) => actions.unit(n.id, value)}
            options={n.unitOptions.map((e) => ({
              value: e,
              label: e,
            }))}
          />
        )}
        {!t && n.flex && !n.flex.error && r && <FlexQuantity n={n} reference={reference} actions={actions} />}
      </TableCell>
      {showReference && (
        <TableCell>
          <UnitNumberInput
            label={'Referință ' + n.name + ' ' + n.neck + ' ' + n.grams}
            unit={n.unit}
            value={reference}
            disabled={!r}
            onChange={(value) => actions.reference(n.id, value)}
          />
        </TableCell>
      )}
      {source !== null && <TableCell>{source}</TableCell>}
      {segPrices ? (
        segPrices.map(([s, price]) => (
          <TableCell key={s} className="num seg-col" data-seg-price={s}>
            {price?.ok ? (
              <PriceCell n={{ ...n, price }} retail={s === 'retail'} isAdmin={isAdmin} segment={s} compact />
            ) : (
              <span className="unavailable" title={price?.error || ''}>
                {price ? 'Indisponibil' : '—'}
              </span>
            )}
          </TableCell>
        ))
      ) : (
        <TableCell className="num">
          {n.price.ok ? (
            <PriceCell
              n={n}
              retail={retail}
              negotiated={negotiated}
              canNegotiate={canNegotiate}
              isAdmin={isAdmin}
              segment={segment}
              onClick={() => actions.negotiate(n)}
            />
          ) : (
            <span className="unavailable">
              {n.price.error?.includes('Recalculare') ? 'Se recalculează…' : 'Indisponibil'}
            </span>
          )}
        </TableCell>
      )}
    </TableRow>
  );
});

/** Prețul unitar; pentru agentul cu drept de negociere, un clic deschide prețul negociat. */
function PriceCell({ n, retail, negotiated, canNegotiate, isAdmin, onClick, segment, compact = false }) {
  let d = retail ? 2 : (n.priceDecimals ?? 4),
    list = n.price.display,
    active = negotiated && negotiated.price < list,
    body = (
      <>
        <b className={'price' + (active ? ' negotiated' : '')}>
          {formatLei(active ? negotiated.price : list, d)}
        </b>
        <small className="cell-small">
          {'/ '}
          {n.unit}
          {/* în coloanele pe categorii, „fără TVA / TVA inclus” e în antet */}
          {compact ? '' : retail ? ' · TVA inclus' : ' · fără TVA'}
        </small>
        {active && (
          <small className="cell-small negotiated-note">
            <s>{formatLei(list, d)}</s> listă · −{formatNumber((1 - negotiated.price / list) * 100, 1)}%
          </small>
        )}
        {negotiated && !active && <small className="flex-warn">Prețul negociat nu mai e sub listă.</small>}
      </>
    );
  // 2.24.0: administratorul ajunge din preț la fișa de calcul (fiecare valoare cu legătura spre locul unde se setează)
  let sheet = isAdmin && (
    <button
      type="button"
      className="calc-sheet-link"
      data-calc-sheet={n.id}
      title="Fișa de calcul: din ce se compune prețul și unde se modifică fiecare valoare"
      onClick={() => focusTo(undefined, 'analysis', { productId: n.id, segment })}
    >
      fișa de calcul ↗
    </button>
  );
  return canNegotiate ? (
    <>
      <button
        type="button"
        className={'price-button' + (active ? ' negotiated' : '')}
        title="Preț negociat (sub politica comercială)"
        aria-label={'Preț negociat ' + n.name}
        onClick={onClick}
      >
        {body}
        <PencilIcon size={11} />
      </button>
      {sheet}
    </>
  ) : (
    <>
      {body}
      {sheet}
    </>
  );
}

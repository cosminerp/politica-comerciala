import * as React from 'react';
import { toast } from 'sonner';
import {
  ArchiveIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CircleCheckIcon,
  CopyIcon,
  FileTextIcon,
  LaptopIcon,
  LayersIcon,
  LoaderCircleIcon,
  LockKeyholeIcon,
  PlusIcon,
  RotateCcwClockIcon,
  SaveIcon,
  Settings2Icon,
  ShieldCheckIcon,
  Trash2Icon,
  XIcon,
} from './icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  setDialogSave,
} from './components/ui/button-dialog';
import { BatchPriceListDialog } from './components/BatchPriceListDialog';
import { changedPricingProductIds, hasPricingChanges, nextPolicyEditionName } from './engine/revisions';
import { familyNames, formatLei, formatNumber, segmentNames } from './lib/format';
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './components/ui/alert-checkbox-table';
import { PublicationDialog } from './components/PublicationDialog';
import { defaultPackagingMode } from './engine/packaging-catalog';
import {
  hasWeightVariants,
  isUsualProduct,
  priceInUnit,
  productBaseName,
  sellingProduct,
  withPricingBatch,
} from './engine/pricing';
import { Field, Input, SelectField } from './components/ui/form-controls';
import { PriceListWorkbench } from './pages/PriceListWorkbench';
import { ForgotPasswordButton } from './components/ForgotPasswordButton';
import { SalesWizard, randomId } from './pages/SalesWizard';
import { createEmptyQuoteDetails } from './lib/quote-details';
import { OfferPreviewDialog } from './components/OfferPreviewDialog';
import { SessionGuard, clearDraft, readDraft, writeDraft } from './components/SessionGuard';
import { describeReferenceIssues, newReferenceIssues } from './engine/integrity';
import { PAGE_INFO } from './lib/pages';
import { ACC_PREFIX, applyFlexFamilies, applyLabels } from './lib/format';
import { PortalRequestsCard } from './pages/clients/portal-admin';
import {
  ActivateRevisionDialog,
  DeleteRevisionDialog,
  ReofferQueueNote,
  ReofferResultDialog,
} from './components/RevisionDialogs';
import {
  AppVersionBadge,
  EmptyState,
  SidebarInset,
  SidebarProvider,
  Toaster,
  apiCall,
  formatDateRo,
  navItems,
} from './components/ui/sidebar';
import { lazyPage } from './lib/lazy-page';
import { FlexItemDialog } from './components/FlexItemDialog';
import { purchasePreview } from './engine/purchase';
import { focusTo, setNavigator } from './lib/focus';
import { ListHeader, ObjectIcon } from './components/record/Record';
import { AppHeader } from './components/ui/app-header';
import { ConfirmOrderDialog } from './components/ConfirmOrderDialog';
import { ClientForm } from './pages/clients/ClientsPage';
import { ProcurementRoleDialog, achRoleSummary } from './pages/procurement/RoleDialog';
import { DocsRoleDialog, docsRoleSummary } from './pages/docs/RoleDialog';
import { CompleteImport } from './pages/complete-copy';
import { syncColorVariants } from './engine/variants';
import {
  configuredProduct,
  flexApplyRecipe,
  flexCleanConfig,
  flexDefaultLine,
  flexRecipeProduct,
} from './engine/flex';

// Paginile de administrare se încarcă la cerere (agenții nu le descarcă deloc).
const FlexiblePage = lazyPage(() => import('./pages/FlexiblePage'), 'FlexiblePage');
const ProductsPage = lazyPage(() => import('./pages/products/ProductsPage'), 'ProductsPage');
const PreformsPage = lazyPage(() => import('./pages/preforms/PreformsPage'), 'PreformsPage');
const CommercialPoliciesPage = lazyPage(
  () => import('./pages/CommercialPoliciesPage'),
  'CommercialPoliciesPage',
);
const MachinesPage = lazyPage(() => import('./pages/MachinesPage'), 'MachinesPage');
const ExpensesPage = lazyPage(() => import('./pages/ExpensesPage'), 'ExpensesPage');
const OverviewPage = lazyPage(() => import('./pages/OverviewPage'), 'OverviewPage');
const EmailSettingsPage = lazyPage(() => import('./pages/EmailSettingsPage'), 'EmailSettingsPage');
const CostAnalysisPage = lazyPage(() => import('./pages/CostAnalysisPage'), 'CostAnalysisPage');
const TransferPage = lazyPage(() => import('./pages/TransferPage'), 'TransferPage');
const ClientsPage = lazyPage(() => import('./pages/clients/ClientsPage'), 'ClientsPage');
const NegotiationsPage = lazyPage(() => import('./pages/NegotiationsPage'), 'NegotiationsPage');
const PurchasePage = lazyPage(() => import('./pages/purchase/PurchasePage'), 'PurchasePage');
const ProcurementPage = lazyPage(() => import('./pages/procurement/ProcurementPage'), 'ProcurementPage');
const DocsPage = lazyPage(() => import('./pages/docs/DocsPage'), 'DocsPage');
const VerifyPage = lazyPage(() => import('./pages/VerifyPage'), 'VerifyPage');
const AccountsPage = lazyPage(() => import('./pages/AccountsPage'), 'AccountsPage');
const ADMIN_PAGES = [
  FlexiblePage,
  ProductsPage,
  PreformsPage,
  CommercialPoliciesPage,
  MachinesPage,
  ExpensesPage,
  OverviewPage,
  EmailSettingsPage,
  CostAnalysisPage,
  TransferPage,
];

var AUDIT_WORDS = {
  admin: 'Administrator',
  buyer: 'Achiziții',
  approver: 'Aprobator',
  viewer: 'Doar citire',
};
/** Jurnalul: rolurile de achiziții și operațiile vechi, scrise în română. */
function auditText(t) {
  return String(t || '')
    .replace(/→ (admin|buyer|approver|viewer)\b/g, (_, r) => '→ ' + AUDIT_WORDS[r])
    .replace(/override manual/g, 'preț manual');
}
export function App() {
  let [initialized, setInitialized] = React.useState(null),
    [loggedIn, setLoggedIn] = React.useState(false),
    [data, setData] = React.useState(null),
    [workState, setWorkState] = React.useState(null),
    [page, setPage] = React.useState('overview'),
    // 2.19.0 · Revenirea la fișa de calcul după un salt spre pagina unde se setează o valoare.
    [backTo, setBackTo] = React.useState(null),
    // Achiziții: datele de pornire ale modulului (drepturi, liste, contoare din meniu) și cheia de reîncărcare a paginii.
    [achBoot, setAchBoot] = React.useState(null),
    [achKey, setAchKey] = React.useState(0),
    [advanced, setAdvanced] = React.useState(false),
    [ctx, setCtx] = React.useState({
      county: 'vrancea',
      segment: 'distributor',
      delivery: 'exw',
      quantity: 1e3,
      fullPallet: true,
    }),
    [editionId, setEditionId] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [loadError, setLoadError] = React.useState(''),
    [dirty, setDirty] = React.useState(false),
    [unusedFilter, setUnusedFilter] = React.useState('all'),
    [unusedQuery, setUnusedQuery] = React.useState(''),
    [basket, setBasket] = React.useState({}),
    // Prețuri negociate (sub politică) pe poziție: { [cheie]: { price, reason } }.
    [negotiated, setNegotiated] = React.useState({}),
    [customer, setCustomer] = React.useState(''),
    [title, setTitle] = React.useState('Listă de prețuri'),
    [notes, setNotes] = React.useState(''),
    [validUntil, setValidUntil] = React.useState(
      new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
    ),
    [parentOfferId, setParentOfferId] = React.useState(null),
    // Dosarul clientului: oferta de la care pornește revizia curentă (număr, dată, autor, câte oferte are clientul).
    [clientFile, setClientFile] = React.useState(null),
    [openOffer, setOpenOffer] = React.useState(null),
    [editionDialog, setEditionDialog] = React.useState(null),
    [editionName, setEditionName] = React.useState(''),
    [cloneName, setCloneName] = React.useState(''),
    [canSetup, setCanSetup] = React.useState(false),
    // 2.25.0: platforma rulează pe laptop (fără internet), cu datele aduse prin copia completă.
    [laptop, setLaptop] = React.useState(false),
    [team, setTeam] = React.useState(null),
    [achRoleUser, setAchRoleUser] = React.useState(null),
    // 2.20.0: documentația produselor (PPWR, fișe de prezentare): datele modulului și rolul colegului.
    [docsBoot, setDocsBoot] = React.useState(null),
    [docsRoleUser, setDocsRoleUser] = React.useState(null),
    [compareData, setCompareData] = React.useState(null),
    [offerKind, setOfferKind] = React.useState('general'),
    [workbenchKey, setWorkbenchKey] = React.useState(0),
    [special, setSpecial] = React.useState(false),
    [flowStep, setFlowStep] = React.useState(1),
    [priceSources, setPriceSources] = React.useState({}),
    [offerSearch, setOfferSearch] = React.useState(''),
    [units, setUnits] = React.useState({}),
    [historicalConfirmed, setHistoricalConfirmed] = React.useState(false),
    [packs, setPacks] = React.useState({}),
    // 2.17.0: cererea din portal din care pornește oferta (se închide la emitere).
    [portalReq, setPortalReq] = React.useState(null),
    // 2.18.0: activarea / ștergerea unei revizii și rezultatul reofertării automate.
    [revAct, setRevAct] = React.useState(null),
    [revDel, setRevDel] = React.useState(null),
    [reofferResult, setReofferResult] = React.useState(null),
    // Reperele flexibile configurate la ofertare: cheie → configurație, denumire, produs al clientului.
    [configs, setConfigs] = React.useState({}),
    [configPrices, setConfigPrices] = React.useState({}),
    [flexDialog, setFlexDialog] = React.useState(null),
    [clientForm, setClientForm] = React.useState(null),
    [confirmOffer, setConfirmOffer] = React.useState(null),
    // 2.14.0: oferta de șters (administrator), cu confirmare.
    [deleteOffer, setDeleteOffer] = React.useState(null),
    [commercial, setCommercial] = React.useState(createEmptyQuoteDetails),
    updateCommercial = (e, t) =>
      setCommercial((n) => ({
        ...n,
        [e]: t,
      })),
    [credentials, setCredentials] = React.useState({
      username: '',
      password: '',
      name: '',
      token: '',
    }),
    [newUser, setNewUser] = React.useState({
      username: '',
      password: '',
      name: '',
      role: 'agent',
    }),
    [passwordReset, setPasswordReset] = React.useState({
      id: '',
      name: '',
      password: '',
    }),
    [newProduct, setNewProduct] = React.useState({
      name: '',
      family: 'pet',
      unit: 'buc',
    }),
    firstLoadRef = React.useRef(true),
    previewKeyRef = React.useRef(''),
    dirtyRef = React.useRef(false),
    // 2.15.0: autentificat cu datele încărcate: o sesiune expirată nu mai golește ecranul (fereastra de reautentificare).
    sessionRef = React.useRef(false),
    // Copia locală a modificărilor nesalvate găsită la încărcare (sesiune întreruptă).
    [draftOffer, setDraftOffer] = React.useState(null);
  dirtyRef.current = dirty;
  sessionRef.current = loggedIn && !!data;
  // 2.16.0: denumirile secțiilor și familiilor din ediție (administratorul le vede pe loc, cât le editează).
  applyLabels(data?.user?.role === 'admin' && workState ? workState : data?.labels);
  data?.user?.role === 'admin' && workState && applyFlexFamilies(workState);
  let loadedEditionRef = React.useRef(''),
    loadSeqRef = React.useRef(0),
    verifiedIdsRef = React.useRef(new Set()),
    [costChanged, setCostChanged] = React.useState(false),
    isAdmin = data?.user?.role === 'admin',
    achRole = data?.user?.ach?.role || null,
    achOnly = !!data?.procurementOnly,
    docsRole = data?.user?.docs?.role || null,
    docsOnly = !!data?.docsOnly,
    isDocs = page.startsWith('doc-'),
    // Cont limitat la un modul (achiziții sau documentație): nu vede politica comercială, clienții sau ofertele.
    moduleOnly = achOnly || docsOnly,
    isAch = page.startsWith('ach-'),
    isPublished = data?.edition?.status === 'published',
    viewingHistory = !!data?.edition && data.edition.id !== data.workingId;
  // 2.19.0: „Înapoi la fișa de calcul” — ținta vine din fișă; dispare la revenire.
  React.useEffect(() => {
    let on = (e) => setBackTo(e.detail);
    window.addEventListener('electric-return', on);
    return () => window.removeEventListener('electric-return', on);
  }, []);
  React.useEffect(() => {
    backTo && page === backTo.page && setBackTo(null);
  }, [page, backTo]);
  // 2.15.0: cât timp există modificări nesalvate, o copie a lor stă în acest browser (se șterge la salvare sau renunțare).
  React.useEffect(() => {
    if (!dirty || !workState || !data?.edition || !data.user || data.edition.id !== data.workingId) return;
    let t = setTimeout(
      () =>
        writeDraft(data.user.id, data.edition.id, {
          savedAt: new Date().toISOString(),
          editionId: data.edition.id,
          revision: data.edition.revision,
          name: editionName,
          state: workState,
        }),
      1500,
    );
    return () => clearTimeout(t);
  }, [workState, dirty, editionName, data]);
  function editState(e) {
    viewingHistory ||
      (setWorkState((t) => {
        if (!t) return t;
        let n = structuredClone(t);
        e(n);
        // 2.27.0: culorile urmează produsul de bază (aceleași câmpuri, același preț).
        syncColorVariants(n);
        // 2.15.0: ce este folosit nu se șterge — o modificare care rupe o legătură nu se aplică.
        let broken = newReferenceIssues(t, n);
        if (broken.length) {
          let msg = describeReferenceIssues(broken, t);
          setTimeout(() => toast.error(msg, { id: 'integrity', duration: 9000 }), 0);
          return t;
        }
        let r = new Set(changedPricingProductIds(t, n));
        (r.size || hasPricingChanges(t, n, [...r])) && setCostChanged(true);
        for (let e of n.products)
          (r.has(e.id)
            ? ((e.reviewed = false), verifiedIdsRef.current.delete(e.id))
            : e.reviewed &&
              !t.products.find((t) => t.id === e.id)?.reviewed &&
              verifiedIdsRef.current.add(e.id),
            e.reviewed || verifiedIdsRef.current.delete(e.id));
        return n;
      }),
      setDirty(true));
  }
  // 2.24.0 · Ediția importată din fișier (Export & import): intră în revizia de lucru, nesalvată, ca orice modificare.
  function importEditionState(next) {
    viewingHistory ||
      (setWorkState((t) => {
        let n = structuredClone(next);
        if (t) {
          let r = new Set(changedPricingProductIds(t, n));
          (r.size || hasPricingChanges(t, n, [...r])) && setCostChanged(true);
        }
        return n;
      }),
      setDirty(true));
  }
  // Prețurile agenților: cererea depinde doar de valorile efective (cantitate, ambalare, unitate) ale fiecărui produs.
  // Aceleași valori = același rezultat, deci bifarea produselor nu mai cere nimic de la server.
  function priceRequest(t, bsk, pks, uns, products, edition) {
    let q = t.quantity ?? 1e3,
      pack = t.packaging ?? null,
      baseUnits = Object.fromEntries((products || []).map((e) => [e.id, e.baseUnit])),
      quantities = {},
      packagings = {},
      accessories = {},
      unitMap = {};
    for (let [id, v] of Object.entries(bsk)) v > 0 && Number.isFinite(v) && v !== q && (quantities[id] = v);
    // 2.16.0: în aceeași hartă stau și închiderile alese la persoane fizice (cheia „acc:<produs>”).
    for (let [id, v] of Object.entries(pks))
      id.startsWith(ACC_PREFIX)
        ? v && (accessories[id.slice(ACC_PREFIX.length)] = v)
        : v != null && v !== pack && (packagings[id] = v);
    for (let [id, v] of Object.entries(uns)) v && v !== baseUnits[id] && (unitMap[id] = v);
    let sorted = (o) =>
        Object.keys(o)
          .sort()
          .map((k) => [k, o[k]]),
      head = [
        edition || '',
        t.county,
        t.segment,
        t.delivery,
        t.locality || '',
        t.clientId || '',
        !!t.fullPallet,
      ];
    return {
      key: JSON.stringify([
        ...head,
        q,
        pack,
        sorted(quantities),
        sorted(packagings),
        sorted(accessories),
        sorted(unitMap),
      ]),
      productKey: (id) =>
        JSON.stringify([
          ...head,
          quantities[id] ?? q,
          packagings[id] ?? pack,
          accessories[id] ?? null,
          unitMap[id] ?? null,
        ]),
      body: { quantities, packagings, accessories, units: unitMap },
    };
  }
  let priceCacheRef = React.useRef(new Map()),
    priceTimerRef = React.useRef(0),
    priceSeqRef = React.useRef(0),
    priceLastRef = React.useRef(0),
    baseLoadRef = React.useRef(''),
    adminPriceCacheRef = React.useRef({ state: null, map: new Map() }),
    catalogListRef = React.useRef([]);
  // Aceeași listă (aceleași obiecte) => același tablou; tabelul de ofertare nu mai refiltrează/resortează degeaba.
  function stableList(list) {
    let prev = catalogListRef.current;
    if (prev.length === list.length && list.every((e, i) => e === prev[i])) return prev;
    return (catalogListRef.current = list);
  }
  function withPriceKeys(products, request) {
    return Object.fromEntries((products || []).map((e) => [e.id, request.productKey(e.id)]));
  }
  function rememberPrices(request, response) {
    let cache = priceCacheRef.current;
    cache.delete(request.key);
    cache.set(request.key, {
      products: response.products,
      priceChanges: response.priceChanges,
      editionId: response.edition?.id,
    });
    cache.size > 60 && cache.delete(cache.keys().next().value);
  }
  async function loadData(e = editionId, t = ctx, n = page) {
    let i = ++loadSeqRef.current,
      scope = ['catalog', 'assistant'].includes(n) ? 'offer' : 'work';
    try {
      let o = await apiCall('data', {
        scope,
        includePrices: false,
        editionId: e,
        context: t,
        packagings: packs,
        units: units,
        quantities: Object.fromEntries(Object.entries(basket).filter(([, e]) => e > 0 && Number.isFinite(e))),
      });
      if (i !== loadSeqRef.current) return null;
      baseLoadRef.current = JSON.stringify([e, o.user.role === 'admin' ? scope : 'agent']);
      if (o.user.role !== 'admin') {
        let request = priceRequest(t, basket, packs, units, o.products, e);
        (rememberPrices(request, o), (o.priceKeys = withPriceKeys(o.products, request)));
      }
      return (
        setData(o),
        setLoggedIn(true),
        firstLoadRef.current &&
          ((firstLoadRef.current = false),
          setPage(
            o.procurementOnly
              ? 'ach-home'
              : o.docsOnly
                ? 'doc-home'
                : o.user.role === 'admin'
                  ? 'overview'
                  : 'catalog',
          ),
          o.user.ach?.role && openAchLink()),
        (!dirtyRef.current || loadedEditionRef.current !== o.edition?.id) &&
          (setWorkState(o.state || null),
          setEditionName(o.edition?.name || ''),
          setDirty(false),
          setCostChanged(false),
          verifiedIdsRef.current.clear(),
          offerDraft(o)),
        (loadedEditionRef.current = o.edition?.id || ''),
        setLoadError(''),
        o
      );
    } catch (e) {
      return (
        i === loadSeqRef.current &&
          (e.status === 401
            ? sessionRef.current || (setLoggedIn(false), setData(null), setWorkState(null))
            : setLoadError(e.message)),
        null
      );
    }
  }
  // Doar prețurile (agenți), cu memorie pe combinații deja calculate și grupare a apăsărilor rapide.
  function refreshPrices() {
    if (!data || isAdmin) return;
    let request = priceRequest(ctx, basket, packs, units, data.products, editionId),
      cached = priceCacheRef.current.get(request.key);
    if (cached && cached.editionId === data.edition?.id) {
      clearTimeout(priceTimerRef.current);
      priceSeqRef.current++;
      data.products !== cached.products &&
        setData(
          (d) =>
            d && {
              ...d,
              products: cached.products,
              priceChanges: cached.priceChanges,
              priceKeys: withPriceKeys(cached.products, request),
            },
        );
      return;
    }
    clearTimeout(priceTimerRef.current);
    let t = ctx,
      seq = ++priceSeqRef.current,
      now = performance.now(),
      // Prima modificare pleacă imediat; modificările rapide (ex. tastarea unei cantități) se grupează.
      delay = now - priceLastRef.current < 300 ? 150 : 0;
    priceLastRef.current = now;
    priceTimerRef.current = setTimeout(async () => {
      try {
        let o = await apiCall('data', {
          scope: 'offer',
          pricesOnly: true,
          editionId,
          context: t,
          ...request.body,
        });
        if (seq !== priceSeqRef.current) return;
        if (o.edition?.id !== data.edition?.id) {
          loadData();
          return;
        }
        (rememberPrices(request, o),
          setData(
            (d) =>
              d && {
                ...d,
                products: o.products,
                priceChanges: o.priceChanges,
                priceKeys: withPriceKeys(o.products, request),
              },
          ),
          setLoadError(''));
      } catch (e) {
        seq === priceSeqRef.current &&
          (e.status === 401
            ? sessionRef.current || (setLoggedIn(false), setData(null), setWorkState(null))
            : setLoadError(e.message));
      }
    }, delay);
  }
  (React.useEffect(() => {
    let e = new URLSearchParams(window.location.hash.slice(1)).get('activation');
    (e &&
      (setCredentials((t) => ({
        ...t,
        token: e,
      })),
      window.history.replaceState({}, '', window.location.pathname)),
      apiCall('status')
        .then((e) => {
          (setInitialized(e.initialized),
            setCanSetup(e.canSetup),
            setLaptop(!!e.laptop),
            e.initialized && loadData());
        })
        .catch((e) => setLoadError(e.message)));
  }, []),
    React.useEffect(() => {
      // Datele de bază se reîncarcă doar la schimbarea ediției sau a zonei (configurare / ofertare).
      if (!loggedIn) return;
      let scope = ['catalog', 'assistant'].includes(page) ? 'offer' : 'work';
      baseLoadRef.current !== JSON.stringify([editionId, isAdmin ? scope : 'agent']) &&
        loadData(editionId, ctx);
    }, [loggedIn, editionId, ['catalog', 'assistant'].includes(page)]),
    React.useEffect(() => {
      // Flexibile (Pallex): lista generală se calculează pe palet plin; ofertele, pe paleții cantității.
      let full = offerKind === 'general';
      setCtx((x) => (x.fullPallet === full ? x : { ...x, fullPallet: full }));
    }, [offerKind]),
    React.useEffect(() => {
      loggedIn && refreshPrices();
    }, [
      ctx.fullPallet,
      ctx.county,
      ctx.segment,
      ctx.delivery,
      ctx.locality,
      ctx.quantity,
      ctx.packaging,
      ctx.clientId,
      basket,
      packs,
      units,
    ]),
    React.useEffect(() => () => clearTimeout(priceTimerRef.current), []),
    React.useEffect(() => {
      // Administratorul: pagina de start imediat, restul paginilor în fundal (apoi navigarea e instantanee).
      if (!isAdmin) return;
      OverviewPage.preload();
      let id = setTimeout(() => ADMIN_PAGES.forEach((p) => p.preload()), 1200);
      return () => clearTimeout(id);
    }, [isAdmin]),
    React.useEffect(() => {
      // După o încărcare făcută cu alte condiții decât cele curente, se cer prețurile potrivite.
      let request =
        !isAdmin && data ? priceRequest(ctx, basket, packs, units, data.products, editionId) : null;
      request &&
        (data.products || []).some((e) => data.priceKeys?.[e.id] !== request.productKey(e.id)) &&
        refreshPrices();
    }, [data]),
    React.useEffect(() => {
      page === 'team' &&
        isAdmin &&
        apiCall('users')
          .then(setTeam)
          .catch((e) => toast.error(e.message));
    }, [page, isAdmin]),
    React.useEffect(() => {
      // Achiziții: contoarele din meniu la autentificare și datele proaspete la fiecare intrare în modul.
      loggedIn && achRole ? refreshAch() : setAchBoot(null);
    }, [loggedIn, achRole, isAch && page]),
    React.useEffect(() => {
      // Documentația: datele proaspete la fiecare intrare într-o pagină a modulului.
      loggedIn && docsRole && isDocs ? refreshDocs() : !docsRole && setDocsBoot(null);
    }, [loggedIn, docsRole, isDocs && page]),
    React.useEffect(() => {
      if (!loggedIn || !achRole) return;
      let f = () => openAchLink();
      window.addEventListener('hashchange', f);
      return () => window.removeEventListener('hashchange', f);
    }, [loggedIn, achRole]));
  let agentPriceRequest =
      !isAdmin && data ? priceRequest(ctx, basket, packs, units, data.products, editionId) : null,
    needsPrices =
      page === 'catalog' ||
      page === 'assistant' ||
      editionDialog === 'compare' ||
      (typeof document < 'u' && !!document.modelContext?.registerTool),
    currentClient = (data?.clients || []).find((c) => c.id === ctx.clientId) || null,
    configuredProducts = React.useMemo(() => {
      let keys = Object.keys(configs);
      if (!needsPrices || !keys.length) return [];
      return keys.map((key) => {
        let item = configs[key],
          unit = units[key] ?? item.unit ?? 'kg',
          quantity = basket[key] ?? item.quantity ?? 1e3,
          base = {
            id: key,
            name: item.name,
            neck: '',
            family: 'film',
            configured: true,
            // Poziție „produs din catalog pe altă rețetă”: fără configurator, doar rețeta diferă.
            recipeLine: !!item.productId,
            item,
            priceDecimals: 4,
          };
        if (workState) {
          let p,
            fs = workState.flexSettings;
          try {
            p = item.productId
              ? flexRecipeProduct(
                  fs,
                  workState.products.find((x) => x.id === item.productId && x.active),
                  item.recipeId,
                  key,
                )
              : configuredProduct(flexApplyRecipe(fs, flexCleanConfig(item.config)), item.name, key);
          } catch (e) {
            return { ...base, unit, unitOptions: [unit], price: { ok: false, error: e.message } };
          }
          let t = { ...ctx, quantity, clientRates: currentClient?.rates || undefined },
            n = priceInUnit(workState, p, t, unit);
          return {
            ...sellingProduct(workState, p, t, unit, n),
            ...base,
            segmentUsed: n.segment,
            internal: n,
          };
        }
        let r = configPrices[key];
        return {
          ...base,
          unit,
          baseUnit: 'kg',
          unitOptions: r?.unitOptions || [unit],
          grams: r?.flex?.netGrams ?? null,
          flex: r?.flex || null,
          segmentUsed: r?.segment,
          price: r?.ok
            ? { ok: true, ...r.price }
            : { ok: false, error: r ? r.error || 'Preț indisponibil.' : 'Recalculare în curs…' },
        };
      });
    }, [needsPrices, configs, configPrices, workState, ctx, basket, units, currentClient]),
    catalogProducts = React.useMemo(() => {
      if (!needsPrices) return [];
      if (workState) {
        // Administrator: calcul local, refolosit pentru produsele ale căror condiții nu s-au schimbat.
        let memo = adminPriceCacheRef.current;
        memo.state !== workState && ((memo.state = workState), (memo.map = new Map()));
        return withPricingBatch(workState, () =>
          stableList(
            workState.products
              .filter((e) => e.active)
              .map((e) => {
                let t = {
                    ...ctx,
                    quantity: basket[e.id] ?? ctx.quantity ?? 1e3,
                    packaging: packs[e.id] ?? ctx.packaging,
                    accessory: packs[ACC_PREFIX + e.id] || null,
                  },
                  unit = units[e.id] ?? e.unit,
                  key = JSON.stringify([t, unit]),
                  hit = memo.map.get(e.id);
                if (hit && hit.key === key && hit.value.detail === e) return hit.value;
                let n = priceInUnit(workState, e, t, unit),
                  value = {
                    ...sellingProduct(workState, e, t, unit, n),
                    detail: e,
                    internal: n,
                  };
                return (memo.map.set(e.id, { key, value }), value);
              }),
          ),
        );
      }
      return stableList(
        (data?.products || []).map((e) => {
          let t = basket[e.id] ?? ctx.quantity ?? 1e3,
            n = t > 0 && Number.isFinite(t) && (e.unit === 'kg' || Number.isInteger(t));
          return data?.priceKeys?.[e.id] === agentPriceRequest?.productKey(e.id) && n
            ? e
            : {
                ...e,
                price: {
                  ok: false,
                  error: n ? 'Recalculare în curs…' : 'Cantitate invalidă',
                },
                variants: {},
              };
        }),
      );
    }, [needsPrices, workState, data, ctx, basket, packs, units]),
    // 2.26.0 · Administratorul: prețurile pe mai multe categorii deodată (coloanele listei generale), calculate local.
    segmentPrices = React.useMemo(
      () =>
        workState && needsPrices
          ? (ids, segs) =>
              withPricingBatch(workState, () => {
                let out = new Map();
                for (let id of ids) {
                  let p = workState.products.find((x) => x.id === id && x.active);
                  if (!p) continue;
                  let row = {};
                  for (let seg of segs) {
                    let t = {
                        ...ctx,
                        segment: seg,
                        quantity: basket[id] ?? ctx.quantity ?? 1e3,
                        packaging: packs[id] ?? ctx.packaging,
                        accessory: packs[ACC_PREFIX + id] || null,
                      },
                      unit = units[id] ?? p.unit;
                    row[seg] = sellingProduct(
                      workState,
                      p,
                      t,
                      unit,
                      priceInUnit(workState, p, t, unit),
                    ).price;
                  }
                  out.set(id, row);
                }
                return out;
              })
          : null,
      [workState, needsPrices, ctx, basket, packs, units],
    ),
    localities = workState?.localities || data?.localities || [],
    // Rețetele active ale flexibilelor: produsul se poate oferta și pe altă rețetă decât cea implicită.
    offerRecipes = React.useMemo(
      () =>
        ((isAdmin ? workState?.flexSettings?.recipes : data?.flexCatalog?.recipes) || []).filter(
          (r) => r.active !== false,
        ),
      [isAdmin, workState?.flexSettings?.recipes, data?.flexCatalog?.recipes],
    ),
    workbenchProducts = React.useMemo(
      () => (configuredProducts.length ? [...configuredProducts, ...catalogProducts] : catalogProducts),
      [configuredProducts, catalogProducts],
    );
  React.useEffect(() => {
    // Agenți: prețul reperelor configurate vine de la server (aceleași reguli ca la emitere).
    if (!loggedIn || isAdmin || !data?.edition || !needsPrices) return;
    let keys = Object.keys(configs);
    if (!keys.length) return void setConfigPrices({});
    let body = {
        editionId: data.edition.id,
        context: {
          county: ctx.county,
          segment: ctx.segment,
          delivery: ctx.delivery,
          locality: ctx.locality || '',
          quantity: ctx.quantity ?? 1e3,
          fullPallet: !!ctx.fullPallet,
          ...(ctx.clientId ? { clientId: ctx.clientId } : {}),
        },
        items: keys.map((k) => ({
          key: k,
          name: configs[k].name,
          ...(configs[k].productId
            ? { productId: configs[k].productId, recipeId: configs[k].recipeId }
            : { config: flexCleanConfig(configs[k].config) }),
          unit: units[k] ?? configs[k].unit ?? 'kg',
          quantity: basket[k] ?? configs[k].quantity ?? 1e3,
        })),
      },
      stop = false,
      id = setTimeout(async () => {
        try {
          let r = await apiCall('flex/quote', body);
          stop || setConfigPrices(Object.fromEntries(r.items.map((x) => [x.key, x])));
        } catch (e) {
          stop || toast.error(e.message);
        }
      }, 200);
    return () => {
      ((stop = true), clearTimeout(id));
    };
  }, [
    loggedIn,
    isAdmin,
    data?.edition?.id,
    needsPrices,
    configs,
    ctx.county,
    ctx.segment,
    ctx.delivery,
    ctx.locality,
    ctx.clientId,
    ctx.fullPallet,
    basket,
    units,
  ]);
  React.useEffect(() => {
    ctx.locality &&
      !localities.some((e) => e.id === ctx.locality && e.countyId === ctx.county) &&
      !dirty &&
      setCtx((e) => ({
        ...e,
        locality: '',
      }));
  }, [data?.edition?.id, workState, ctx.locality, ctx.county]);
  // 2.23.0: asistentul de formule este ascuns peste tot; formula se vede și se scrie în fișa produsului.
  function openFormula(e, t) {
    t ? focusTo(navigate, 'costs', { productId: t }) : navigate('costs');
  }
  let [batchResult, setBatchResult] = React.useState(null),
    requestKeysRef = React.useRef({}),
    requestSignatureRef = React.useRef(''),
    batchSelectionRef = React.useRef(null);
  (Object.entries(basket).map(([e, t]) => ({
    id: e,
    product: catalogProducts.find((t) => t.id === e),
    quantity: t,
  })),
    React.useEffect(() => {
      previewKeyRef.current = '';
    }, [
      basket,
      packs,
      units,
      priceSources,
      historicalConfirmed,
      ctx,
      editionId,
      title,
      customer,
      validUntil,
      notes,
      parentOfferId,
      commercial,
      offerKind,
    ]),
    React.useEffect(() => {
      let e = (e) => {
        dirtyRef.current && (e.preventDefault(), (e.returnValue = ''));
      };
      return (
        window.addEventListener('beforeunload', e),
        () => window.removeEventListener('beforeunload', e)
      );
    }, []));
  function navigate(e) {
    // 2.16.0: o singură pagină de ambalare — Cheltuieli → Ambalaje (legăturile vechi „Ambalare” duc acolo).
    if (e === 'packaging') return focusTo(navigate, 'expenses', { tab: 'packaging' });
    // Același meniu din Achiziții apăsat din nou: lista de la început (ca filele din Salesforce).
    if (e === page && e.startsWith('ach-')) return setAchKey((k) => k + 1);
    if (e === page && e.startsWith('doc-')) return setAchKey((k) => k + 1);
    if (
      dirty &&
      (['catalog', 'assistant', 'offers', 'versions'].includes(e) ||
        ['catalog', 'assistant', 'offers', 'versions'].includes(page))
    ) {
      toast.error('Salvează modificările înainte de a schimba versiunea consultată.');
      return;
    }
    (dirty || (setEditionId(''), setHistoricalConfirmed(false)), setPage(e));
  }
  // 2.24.0: salturile din valorile calculate (CalcValue) folosesc aceeași navigare.
  // (fără reîncărcarea paginii deja deschise: Achizițiile / Documentele ar reveni la listă)
  setNavigator((e) => e !== page && navigate(e));
  /** Legăturile din notificări (#ach/comanda/<id>, #ach/furnizor/<id>, #ach/produs/<id>, #ach/preturi/<filă>). */
  function openAchLink() {
    let m = window.location.hash.match(/^#ach\/(comanda|furnizor|produs|preturi)\/([A-Za-z0-9_-]{1,64})$/);
    if (!m) return false;
    window.history.replaceState({}, '', window.location.pathname);
    let [, kind, id] = m;
    kind === 'preturi'
      ? focusTo(setPage, 'ach-prices', { tab: id })
      : focusTo(setPage, { comanda: 'ach-orders', furnizor: 'ach-suppliers', produs: 'ach-products' }[kind], {
          id,
        });
    return true;
  }
  function refreshDocs() {
    return apiCall('ppwr/boot')
      .then((b) => (setDocsBoot(b), b))
      .catch((e) => (e.status !== 401 && toast.error(e.message), null));
  }
  function refreshAch() {
    return apiCall('ach/boot')
      .then((b) => (setAchBoot(b), b))
      .catch((e) => (e.status !== 401 && toast.error(e.message), null));
  }
  let blockIfDirty = () =>
    dirty ? (toast.error('Salvează modificările ediției înainte de această operațiune.'), true) : false;
  async function runBusy(e) {
    setBusy(true);
    try {
      await e();
    } catch (e) {
      // Sesiunea expirată are fereastra ei (reautentificare pe loc); restul erorilor apar ca mesaj.
      e.status === 401 && sessionRef.current ? null : toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function submitLogin(n) {
    (n.preventDefault(), setLoadError(''), setBusy(true));
    try {
      (await apiCall(initialized ? 'login' : 'setup', credentials),
        setCredentials((e) => ({
          ...e,
          password: '',
          token: '',
        })),
        setInitialized(true),
        await loadData());
    } catch (e) {
      setLoadError(e.message);
    } finally {
      setBusy(false);
    }
  }
  /** O copie locală a modificărilor nesalvate (sesiune întreruptă, pagină închisă) se propune la încărcarea ediției. */
  function offerDraft(o) {
    if (!o?.user || o.user.role !== 'admin' || !o.edition || o.edition.id !== o.workingId)
      return setDraftOffer(null);
    let d = readDraft(o.user.id, o.edition.id);
    if (!d || JSON.stringify(d.state) === JSON.stringify(o.state))
      return (d && clearDraft(o.user.id, o.edition.id), setDraftOffer(null));
    setDraftOffer({ ...d, current: d.revision === o.edition.revision });
  }
  function restoreDraft() {
    let d = draftOffer;
    (setWorkState(d.state),
      setEditionName(d.name || editionName),
      (dirtyRef.current = true),
      setDirty(true),
      setDraftOffer(null),
      toast.success('Modificările au fost restaurate. Verifică-le și apasă „Salvează modificările”.'));
  }
  function dropDraft() {
    (clearDraft(data.user.id, data.edition.id), setDraftOffer(null));
  }
  // 2.23.0: „Salvează” din bara de sus a ferestrelor salvează ediția de lucru (administrator).
  React.useEffect(() =>
    setDialogSave({
      enabled: !!isAdmin && !!workState && !viewingHistory,
      dirty: !!dirty,
      busy: !!busy,
      save: saveEdition,
    }),
  );
  async function saveEdition() {
    workState &&
      (await runBusy(async () => {
        let e = await apiCall('edition/save', {
          id: data.edition.id,
          revision: data.edition.revision,
          name: editionName,
          state: workState,
          verifiedIds: [...verifiedIdsRef.current],
        });
        ((dirtyRef.current = false), setDirty(false), setCostChanged(false), verifiedIdsRef.current.clear());
        clearDraft(data.user.id, data.edition.id);
        let t = e.id || data.edition.id;
        (setEditionId(t),
          await loadData(t),
          toast.success(e.costRevision ? 'Salvat: ' + e.name : 'Modificările au fost salvate.'));
      }));
  }
  async function openOfferById(e) {
    await runBusy(async () => setOpenOffer(await apiCall('quote/' + e)));
  }
  function buildQuoteRequests(e, t) {
    let n = t || basket,
      r = e?.length ? e : [ctx.segment],
      a = {
        ...ctx,
        locality: '',
        ...commercial,
        offerKind: offerKind,
        editionId: data.edition.id,
        historicalEdition: historicalConfirmed && data.edition.id !== data.activeId,
        title: title,
        customer: customer,
        validUntil: validUntil,
        notes: notes,
        parentId: offerKind === 'general' ? null : parentOfferId,
        clientId: ctx.clientId || null,
        portalRequestId: portalReq && portalReq.clientId === ctx.clientId ? portalReq.id : null,
        items: Object.entries(n)
          .map(([e, t]) =>
            configs[e]?.productId
              ? {
                  id: e,
                  quantity: t,
                  source: priceSources[e],
                  unit: units[e] ?? configs[e].unit ?? 'kg',
                  productId: configs[e].productId,
                  recipeId: configs[e].recipeId,
                }
              : configs[e]
                ? {
                    id: e,
                    quantity: t,
                    source: priceSources[e],
                    unit: units[e] ?? configs[e].unit ?? 'kg',
                    config: flexCleanConfig(configs[e].config),
                    name: configs[e].name,
                    clientProductId: configs[e].clientProductId ?? null,
                  }
                : {
                    id: e,
                    quantity: t,
                    source: priceSources[e],
                    unit: units[e],
                    packaging: packs[e] ?? ctx.packaging,
                    ...(ctx.segment === 'retail' && packs[ACC_PREFIX + e]
                      ? { accessory: packs[ACC_PREFIX + e] }
                      : {}),
                  },
          )
          .map((x) => ({ ...x, negotiated: r.length === 1 ? (negotiated[x.id] ?? null) : null })),
      },
      o = JSON.stringify([a, r]);
    return (
      requestSignatureRef.current !== o && ((requestSignatureRef.current = o), (requestKeysRef.current = {})),
      r.map((e) => ({
        ...a,
        segment: e,
        requestKey: requestKeysRef.current[e] ?? (requestKeysRef.current[e] = randomId()),
      }))
    );
  }
  /** Editorul de preț negociat: lista și minimul de la server, pentru o singură poziție a ofertei curente. */
  async function checkNegotiation(segs, bsk, id) {
    let sig = requestSignatureRef.current,
      keys = requestKeysRef.current,
      req = buildQuoteRequests(segs, bsk)[0];
    ((requestSignatureRef.current = sig), (requestKeysRef.current = keys));
    return apiCall('negotiation/check', {
      itemId: id,
      request: {
        ...req,
        items: req.items.filter((x) => x.id === id).map((x) => ({ ...x, negotiated: null })),
      },
    });
  }
  async function previewQuote(e, t) {
    blockIfDirty() ||
      (await runBusy(async () => {
        let n = buildQuoteRequests(e, t);
        n.length > 1
          ? ((batchSelectionRef.current = {
              segments: e,
              selection: t,
            }),
            setBatchResult(
              await apiCall('quote/batch-preview', {
                requests: n,
              }),
            ))
          : setOpenOffer(await apiCall('quote/preview', n[0]));
      }));
  }
  async function saveQuote(e, t) {
    if (!blockIfDirty()) {
      if (!Object.keys(t || basket).length) {
        toast.error('Selectează cel puțin un produs.');
        return;
      }
      await runBusy(async () => {
        let n = buildQuoteRequests(e, t);
        (n.length > 1
          ? setBatchResult(
              await apiCall('quote/batch', {
                requests: n,
              }),
            )
          : setOpenOffer(await apiCall('quote/' + (await apiCall('quote', n[0])).id)),
          await loadData(),
          // 2.17.0: cererea din portal a fost ofertată (închisă de server); următoarea emitere nu o mai leagă.
          setPortalReq(null),
          toast.success(
            n.length > 1
              ? `${n.length} liste au fost salvate, cu prețuri separate pe categorie.`
              : 'Lista a fost salvată. Prețurile ei rămân neschimbate.',
          ));
      });
    }
  }
  function addToBasket(e) {
    (setBasket((t) => ({
      ...t,
      [e]: t[e] || ctx.quantity || 1e3,
    })),
      (previewKeyRef.current = ''));
  }
  function newOffer() {
    blockIfDirty() ||
      (setPortalReq(null),
      setWorkbenchKey((e) => e + 1),
      setBatchResult(null),
      (requestKeysRef.current = {}),
      (requestSignatureRef.current = ''),
      setFlowStep(1),
      setOfferKind('general'),
      setSpecial(false),
      setEditionId(''),
      setHistoricalConfirmed(false),
      setBasket({}),
      setNegotiated({}),
      setClientFile(null),
      setPacks({}),
      setUnits({}),
      setConfigs({}),
      setConfigPrices({}),
      setCtx((c) => ({ ...c, clientId: null })),
      setPriceSources({}),
      setCustomer(''),
      setTitle('Listă de prețuri'),
      setNotes(''),
      setCommercial({
        ...createEmptyQuoteDetails(),
        deliveryCity: localities.find((e) => e.id === ctx.locality)?.name || '',
      }),
      setValidUntil(new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)),
      setParentOfferId(null),
      setPage('catalog'),
      (previewKeyRef.current = ''));
  }
  /** Clientul ofertei: numele, categoria internă și județul se preiau din fișa lui. */
  function selectClient(c) {
    // Prețurile negociate sunt ale clientului: la schimbarea lui se renunță la ele.
    c?.id !== ctx.clientId && setNegotiated({});
    if (!c) {
      (setCtx((x) => ({ ...x, clientId: null })), setCustomer(''));
      return;
    }
    (setCtx((x) => ({
      ...x,
      clientId: c.id,
      segment: c.segment || x.segment,
      county: c.county || x.county,
      locality: '',
    })),
      setCustomer(c.name),
      setCommercial((x) => ({
        ...x,
        customerContact: x.customerContact || c.contactName || '',
        deliveryCity: c.city || x.deliveryCity,
        deliveryAddress: x.deliveryAddress || c.address || '',
      })));
  }
  /** Ofertă nouă pentru un client (din fișa clientului), opțional cu produse configurate ale lui. */
  async function startClientOffer(c, products = []) {
    if (blockIfDirty()) return;
    if (await openClientFile(c, clientProductsMerge(products))) return;
    newOffer();
    setOfferKind('custom');
    setSpecial(true);
    setTitle('Ofertă ' + c.name);
    selectClient(c);
    if (products.length) {
      let next = {},
        q = {},
        u = {};
      for (let p of products) {
        let key = 'cp:' + p.id,
          d = defaultFlexLine(p.config);
        next[key] = { config: p.config, name: p.name, clientProductId: p.id, ...d };
        // Cantitatea implicită: minimul de fabricație, în bucăți la produsele cu bucată (calculat local).
        ((q[key] = d.quantity), (u[key] = d.unit));
      }
      (setConfigs(next), setFlowStep(2));
      (setBasket(q), setUnits(u));
    }
    setPage('catalog');
  }
  /** Produsele configurate ale clientului, ca poziții noi (cantitatea implicită: minimul de fabricație în kg). */
  function clientProductsMerge(products) {
    if (!products.length) return null;
    let m = { basket: {}, configs: {}, units: {}, packs: {} };
    for (let p of products) {
      let key = 'cp:' + p.id,
        d = defaultFlexLine(p.config);
      m.configs[key] = { config: p.config, name: p.name, clientProductId: p.id, ...d };
      m.basket[key] = d.quantity;
      m.units[key] = d.unit;
    }
    return m;
  }
  /** Unitatea și cantitatea implicite ale unui produs configurat (bucăți la produsele cu bucată, minimul). */
  function defaultFlexLine(config) {
    let cat = data.flexCatalog,
      fam = cat?.families.find((f) => f.id === config.familyId);
    try {
      let fs = { materials: cat.materials, recipes: cat.recipes };
      return flexDefaultLine(fs, fam, flexApplyRecipe(fs, config));
    } catch {
      return { unit: 'kg', quantity: 1e3 };
    }
  }
  /** Ofertă din cererea trimisă de client în portal: aceleași produse, cantități, unități, ambalări și rețete. */
  async function startRequestOffer(c, req) {
    if (blockIfDirty()) return;
    let b = {},
      u = {},
      pk = {},
      cf = {},
      skipped = 0;
    for (let l of req.lines || []) {
      if (!l.ref || !(l.quantity > 0)) continue;
      let [kind, ...rest] = l.ref.split(':'),
        id = rest.join(':');
      if (kind === 'p') ((b[id] = l.quantity), (u[id] = l.unit), l.packaging && (pk[id] = l.packaging));
      else if (kind === 'r') {
        let key = 'rcp:' + id;
        cf[key] = { productId: rest[0], recipeId: rest[1], name: l.name, unit: l.unit, quantity: l.quantity };
        ((b[key] = l.quantity), (u[key] = l.unit));
      } else if (kind === 'c' && l.config) {
        let own = (c.products || []).find((p) => p.id === id),
          key = own ? 'cp:' + id : 'cfg:' + randomId();
        cf[key] = {
          config: l.config,
          name: l.name,
          clientProductId: own ? id : null,
          unit: l.unit,
          quantity: l.quantity,
        };
        ((b[key] = l.quantity), (u[key] = l.unit));
      } else skipped++;
    }
    // Clientul cu oferte: cererea se adaugă peste ultima ofertă (aceeași revizie); altfel, ofertă nouă.
    if (await openClientFile(c, { basket: b, configs: cf, units: u, packs: pk })) {
      setCtx((x) => ({ ...x, delivery: req.delivery === 'truck' ? 'truck' : 'exw' }));
    } else {
      await startClientOffer(c);
      (setConfigs(cf), setBasket(b), setUnits(u), setPacks(pk), setFlowStep(2));
      setCtx((x) => ({ ...x, delivery: req.delivery === 'truck' ? 'truck' : 'exw' }));
    }
    // 2.17.0: după pregătirea ofertei (oferta nouă golește cererea legată); la emitere, cererea devine „Ofertată”.
    setPortalReq({ id: req.id, number: req.number, clientId: c.id });
    toast.success(
      'Oferta pornește din cererea ' +
        req.number +
        '.' +
        (skipped ? ' ' + skipped + ' poziții nu au putut fi preluate.' : ''),
    );
  }
  /** 2.17.0: „Ofertează” din lista cererilor din portal: fișa clientului (cu reperele lui) și cererea completă. */
  async function offerPortalRequest(r) {
    try {
      let sheet = await apiCall('client/' + r.client.id),
        full = (sheet.portalRequests || []).find((x) => x.id === r.id) || r;
      await startRequestOffer(sheet.client, full);
      setPage('catalog');
    } catch (e) {
      toast.error(e.message);
    }
  }
  async function refreshClients() {
    try {
      let r = await apiCall('clients');
      setData((d) => d && { ...d, clients: r.clients });
      return r.clients;
    } catch (e) {
      toast.error(e.message);
      return null;
    }
  }
  /** Adaugă sau actualizează un reper configurat; opțional îl salvează și în fișa clientului. */
  async function saveFlexItem(item) {
    let key = item.key || 'cfg:' + randomId(),
      clientProductId = item.clientProductId ?? null,
      before = configs[key];
    // Produs al clientului modificat în ofertă: fișa clientului primește noua configurație (cea veche rămâne în istoric).
    if (
      clientProductId &&
      ctx.clientId &&
      before &&
      JSON.stringify(flexCleanConfig(before.config)) !== JSON.stringify(flexCleanConfig(item.config))
    ) {
      try {
        await apiCall('client/product', {
          clientId: ctx.clientId,
          product: { id: clientProductId, name: item.name, config: flexCleanConfig(item.config) },
        });
        refreshClients();
      } catch (e) {
        toast.error(e.message);
      }
    }
    if (item.saveToClient && ctx.clientId) {
      try {
        let c = await apiCall('client/product', {
          clientId: ctx.clientId,
          product: { id: null, name: item.name, config: flexCleanConfig(item.config) },
        });
        // Reper identic deja salvat la client: serverul întoarce produsul existent (fără duplicat).
        clientProductId = c.savedProductId ?? c.products.at(-1)?.id ?? null;
        c.reused && toast.info('Clientul are deja acest reper: se folosește produsul existent.');
        refreshClients();
      } catch (e) {
        toast.error(e.message);
      }
    }
    (setConfigs((x) => ({
      ...x,
      [key]: {
        config: item.config,
        name: item.name,
        clientProductId,
        unit: item.unit,
        quantity: item.quantity,
      },
    })),
      setUnits((x) => ({ ...x, [key]: item.unit })),
      setBasket((x) => ({ ...x, [key]: item.quantity })),
      setFlexDialog(null));
  }
  /** Același produs din catalog, ofertat și pe altă rețetă (o poziție nouă, cu cheia produs + rețetă). */
  function addRecipeLine(p, recipeId) {
    let key = 'rcp:' + p.id + ':' + recipeId;
    if (configs[key]) return void toast.info('Produsul este deja în ofertă pe această rețetă.');
    let unit = units[p.id] ?? p.unit,
      quantity = basket[p.id] ?? ctx.quantity ?? 1e3;
    (setConfigs((x) => ({ ...x, [key]: { productId: p.id, recipeId, name: p.name, unit, quantity } })),
      setUnits((x) => ({ ...x, [key]: unit })),
      setBasket((x) => ({ ...x, [key]: quantity })));
  }
  function removeFlexItem(key) {
    (setConfigs((x) => {
      let n = { ...x };
      return (delete n[key], n);
    }),
      setBasket((x) => {
        let n = { ...x };
        return (delete n[key], n);
      }));
  }
  function reoffer(e, merge = null, file = null) {
    if (blockIfDirty()) return;
    // Produsele alese înainte (sau cerute de client) se adaugă peste pozițiile ofertei vechi.
    let oldConfigs = Object.fromEntries(
        e.lines
          .filter((l) => (l.kind === 'config' && l.flex?.config) || (l.kind === 'recipe' && l.productId))
          .map((l) => [
            l.id,
            l.kind === 'recipe'
              ? {
                  productId: l.productId,
                  recipeId: l.recipeId,
                  name: l.name,
                  unit: l.unit,
                  quantity: l.quantity,
                }
              : {
                  config: l.flex.config,
                  name: l.name,
                  clientProductId: l.clientProductId ?? null,
                  unit: l.unit,
                  quantity: l.quantity,
                },
          ]),
      ),
      add = { basket: {}, configs: {}, units: {}, packs: {} };
    for (let [k, v] of Object.entries(merge?.basket || {})) {
      let cfg = merge.configs?.[k],
        // Același produs al clientului (sau aceeași rețetă) din oferta veche: se actualizează rândul existent.
        same = cfg
          ? Object.keys(oldConfigs).find(
              (o) =>
                (cfg.clientProductId && oldConfigs[o].clientProductId === cfg.clientProductId) ||
                (cfg.productId &&
                  oldConfigs[o].productId === cfg.productId &&
                  oldConfigs[o].recipeId === cfg.recipeId),
            )
          : null,
        key = same || k;
      add.basket[key] = v;
      cfg && !same && (add.configs[key] = cfg);
      merge.units?.[k] && (add.units[key] = merge.units[k]);
      merge.packs?.[k] && (add.packs[key] = merge.packs[k]);
    }
    setClientFile(file);
    (setWorkbenchKey((e) => e + 1),
      // O nouă variantă pornește de la prețurile de listă; prețul negociat se reintroduce (cu minimul calculat).
      setNegotiated({}),
      setFlowStep(2),
      setOfferKind('custom'),
      setOpenOffer(null),
      setHistoricalConfirmed(false),
      setPriceSources(
        Object.fromEntries(
          e.lines.map((t) => [
            t.id,
            {
              name: e.number + ' · ' + e.editionName,
              price: t.unitPrice,
              currency: 'RON',
              unit: t.unit,
              vatMode: e.retail ? 'gross' : 'net',
              vatRate: e.vat,
              unitsPerOfferUnit: 1,
              offerUnit: t.unit,
            },
          ]),
        ),
      ),
      setUnits({ ...Object.fromEntries(e.lines.map((e) => [e.id, e.unit])), ...add.units }),
      setConfigs({ ...oldConfigs, ...add.configs }),
      setConfigPrices({}),
      setPacks({
        ...Object.fromEntries(e.lines.filter((e) => e.packaging).map((e) => [e.id, e.packaging])),
        ...Object.fromEntries(
          e.lines.filter((e) => e.accessory).map((e) => [ACC_PREFIX + e.id, e.accessory]),
        ),
        ...add.packs,
      }),
      setBasket({ ...Object.fromEntries(e.lines.map((e) => [e.id, e.quantity])), ...add.basket }),
      setCustomer(e.customer),
      // Titlul rămâne cel inițial; revizia apare în document („Revizia 2”) și în numele fișierului („Rev2”).
      setTitle(e.title.replace(/(\s·\s(revizie|revizia \d+))+$/i, '')),
      setNotes(e.notes),
      setCommercial(Object.fromEntries(Object.keys(createEmptyQuoteDetails()).map((t) => [t, e[t] || '']))),
      setParentOfferId(e.id),
      setCtx({
        county: e.county,
        segment: e.segment,
        delivery: e.delivery,
        locality: e.locality || '',
        quantity: 1e3,
        clientId: e.clientId || null,
      }),
      setEditionId(data.activeId || ''),
      setPage('catalog'),
      (previewKeyRef.current = ''),
      file || toast.info('Revizia folosește ediția activă. Oferta inițială este păstrată.'));
  }
  /**
   * Dosarul clientului: dacă are deja oferte, orice ofertă nouă pentru el pornește de la cea mai nouă (oricare
   * coleg a emis-o), ca revizie; produsele alese sau cerute se adaugă peste ea. Întoarce false dacă nu are oferte.
   */
  async function openClientFile(c, merge = null) {
    let r;
    try {
      r = await apiCall('client/' + c.id + '/latest');
    } catch (err) {
      toast.error(err.message);
      return false;
    }
    if (!r.offer) return false;
    let o = r.offer,
      file = {
        number: o.number,
        date: o.createdAt,
        author: o.author,
        revision: o.revision || 1,
        count: r.count,
        client: c.name,
      };
    reoffer(o, merge, file);
    // Categoria și județul (adresa de descărcare) se iau din fișa de acum a clientului.
    setCtx((x) => ({ ...x, segment: c.segment || x.segment, county: c.county || x.county }));
    toast.info(
      c.name +
        ' are deja ' +
        (r.count === 1 ? 'o ofertă' : r.count + ' oferte') +
        '. Lucrezi pe revizia ultimei oferte (' +
        o.number +
        '): adaugă produsele noi.',
    );
    return true;
  }
  /** Reofertare din istoric: dacă oferta are între timp o revizie mai nouă, se pornește de la aceea. */
  async function reofferLatest(o) {
    if (!o.clientId) return reoffer(o);
    let c = (data.clients || []).find((x) => x.id === o.clientId);
    if (!c) return reoffer(o);
    let r = await apiCall('client/' + c.id + '/latest');
    if (r.offer && r.offer.id !== o.id)
      toast.info('Am deschis cea mai nouă ofertă a clientului: ' + r.offer.number + '.');
    let last = r.offer || o;
    reoffer(last, null, {
      number: last.number,
      date: last.createdAt || last.date,
      author: last.author,
      revision: last.revision || 1,
      count: r.count,
      client: c.name,
    });
  }
  /** Clientul ales în ofertare: dacă are deja oferte, oferta devine revizia ultimei (cu produsele alese până acum). */
  async function pickClient(c) {
    if (!c || c.id === ctx.clientId) return selectClient(c);
    let merge = { basket, configs, units, packs };
    if (await openClientFile(c, merge)) return;
    // Client fără oferte: oferta e nouă (nu mai e revizia altui client).
    (parentOfferId && (setParentOfferId(null), setPriceSources({})), setClientFile(null));
    selectClient(c);
  }
  return (
    React.useEffect(() => {
      let e = document.modelContext;
      if (!e?.registerTool || !loggedIn) return;
      let t = new AbortController();
      for (let n of [
        {
          name: 'search_offer_catalog',
          description: 'Search the price catalogue for the currently selected county and commercial segment.',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
              },
            },
            required: ['query'],
            additionalProperties: false,
          },
          annotations: {
            readOnlyHint: true,
          },
          execute: async (e) => {
            if (typeof e?.query != 'string') throw Error('query is required');
            return catalogProducts
              .filter(
                (t) => (special || isUsualProduct(t)) && t.name.toLowerCase().includes(e.query.toLowerCase()),
              )
              .map((e) => ({
                id: e.id,
                name: e.name,
                unit: e.unit,
                price: e.price,
              }))
              .slice(0, 50);
          },
        },
        {
          name: 'stage_offer_products',
          description:
            'Add selected product IDs and quantities to the visible draft offer. Does not save or issue the offer.',
          inputSchema: {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: {
                      type: 'string',
                    },
                    quantity: {
                      type: 'number',
                      exclusiveMinimum: 0,
                    },
                  },
                  required: ['id', 'quantity'],
                  additionalProperties: false,
                },
              },
            },
            required: ['items'],
            additionalProperties: false,
          },
          annotations: {
            readOnlyHint: false,
          },
          execute: async (e) => {
            if (
              !Array.isArray(e?.items) ||
              e.items.length > 500 ||
              e.items.some(
                (e) =>
                  typeof e.id != 'string' ||
                  !Number.isFinite(e.quantity) ||
                  e.quantity <= 0 ||
                  !catalogProducts.some((t) => t.id === e.id && t.price.ok),
              )
            )
              throw Error('Produse sau cantități invalide.');
            return (
              setBasket((t) => ({
                ...t,
                ...Object.fromEntries(e.items.map((e) => [e.id, e.quantity])),
              })),
              setPage('catalog'),
              setFlowStep(2),
              (previewKeyRef.current = ''),
              {
                staged: e.items.length,
                saved: false,
              }
            );
          },
        },
      ])
        try {
          Promise.resolve(
            e.registerTool(n, {
              signal: t.signal,
            }),
          ).catch(() => {});
        } catch {}
      return () => t.abort();
    }, [loggedIn, catalogProducts, special]),
    loggedIn ? (
      <SidebarProvider
        style={{
          '--sidebar-width': '14rem',
        }}
      >
        <SidebarInset>
          <AppHeader
            items={navItems.filter((e) =>
              e.ach
                ? achRole && (!e.achAdmin || achRole === 'admin')
                : e.docs
                  ? !!docsRole
                  : !moduleOnly && (!e.admin || isAdmin),
            )}
            isAdmin={isAdmin}
            page={page}
            // 2.15.0: submeniul (fila unei pagini) deschide pagina direct pe fila aleasă.
            onNavigate={(id, sub) => (sub ? focusTo(navigate, id, sub) : navigate(id))}
            home={isAdmin ? 'overview' : achOnly ? 'ach-home' : docsOnly ? 'doc-home' : 'catalog'}
            appName={achOnly ? 'Achiziții' : docsOnly ? 'Documente' : 'Politică comercială'}
            badge={(id) =>
              id === 'offers'
                ? { n: data.quotes.length }
                : id === 'negotiations'
                  ? { n: data.quotes.filter((q) => +q.negotiated).length }
                  : id === 'ach-orders' && achBoot
                    ? {
                        n: achBoot.counts.deAprobat + achBoot.counts.modificari + (achBoot.counts.bat || 0),
                        hot: true,
                        title: 'De aprobat și cu modificări de la furnizor',
                      }
                    : id === 'ach-prices' && achBoot
                      ? { n: achBoot.counts.propuneri, hot: true, title: 'Prețuri propuse de furnizori' }
                      : null
            }
            user={{
              name: data.user.name,
              role: isAdmin
                ? 'Administrator'
                : achOnly
                  ? 'Achiziții · ' + (data.user.ach?.roleName || '')
                  : docsOnly
                    ? 'Documente · ' + (data.user.docs?.roleName || '')
                    : 'Agent de vânzări' + (achRole ? ' · achiziții' : '') + (docsRole ? ' · documente' : ''),
              note: achOnly
                ? 'Ai acces la modulul Achiziții: comenzi, furnizori și prețuri.'
                : docsOnly
                  ? 'Ai acces la Documente: documentația produselor (dosare PPWR, fișe de prezentare, șabloane, revizii), contractele și documentele clienților.'
                  : isAdmin
                    ? 'Costurile și formulele sunt vizibile doar administratorilor.'
                    : 'Ai acces la prețurile comerciale și la ofertele tale.',
            }}
            onLogout={() =>
              runBusy(async () => {
                (await apiCall('logout', {}),
                  priceCacheRef.current.clear(),
                  (baseLoadRef.current = ''),
                  (firstLoadRef.current = true),
                  (dirtyRef.current = false),
                  setDirty(false),
                  setEditionId(''),
                  setLoggedIn(false),
                  setWorkState(null),
                  setData(null),
                  setBasket({}),
                  setPacks({}),
                  setUnits({}),
                  setPriceSources({}),
                  setAchBoot(null),
                  setDocsBoot(null),
                  setHistoricalConfirmed(false));
              })
            }
            right={
              <>
                {isAdmin && !isAch && !isDocs && !['catalog', 'assistant', 'offers'].includes(page) && (
                  <button
                    className={'mode-toggle ' + (advanced ? 'active' : '')}
                    onClick={() => setAdvanced((e) => !e)}
                  >
                    <Settings2Icon size={15} />
                    {advanced ? 'Mod avansat' : 'Mod simplu'}
                  </button>
                )}
                {laptop && (
                  <span
                    className="status-pill laptop-pill"
                    title="Platforma de pe acest laptop, fără internet"
                    data-laptop-pill
                  >
                    <LaptopIcon size={13} />
                    Laptop
                  </span>
                )}
                {!isAch && !isDocs && !moduleOnly && (
                  <span className={'status-pill ' + (isPublished ? 'green' : 'amber')}>
                    {isPublished ? 'Ediție publicată' : 'Ediție în lucru'}
                  </span>
                )}
                <span className="date-today">
                  {new Date().toLocaleDateString('ro-RO', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </>
            }
          />
          <main className="workspace" data-page={page} data-flow-step={flowStep}>
            {backTo && page !== backTo.page && (
              <div className="return-chip" data-return-chip>
                <button type="button" onClick={() => focusTo(navigate, backTo.page, backTo.target)}>
                  <ArrowLeftIcon size={14} />
                  Înapoi la fișa de calcul
                  <small>{backTo.label}</small>
                </button>
                <button type="button" aria-label="Ascunde" onClick={() => setBackTo(null)}>
                  <XIcon size={13} />
                </button>
              </div>
            )}
            <div className="page-heading">
              {(() => {
                let NavIcon = navItems.find((e) => e.id === page)?.icon;
                return (
                  <ObjectIcon
                    icon={NavIcon}
                    tone={
                      isDocs
                        ? 'green'
                        : isAch
                          ? 'orange'
                          : ['catalog', 'assistant', 'offers', 'clients', 'negotiations'].includes(page)
                            ? 'brand'
                            : 'slate'
                    }
                  />
                );
              })()}
              <div className="page-heading-text">
                <p className="eyebrow">
                  {isDocs
                    ? 'DOCUMENTAȚIE'
                    : isAch
                      ? 'ACHIZIȚII'
                      : ['catalog', 'assistant', 'offers', 'clients', 'negotiations'].includes(page)
                        ? 'COMERCIAL'
                        : 'BACK-OFFICE'}
                </p>
                <h1>{navItems.find((e) => e.id === page)?.label}</h1>
                <p>{PAGE_INFO[page]}</p>
              </div>
              {['catalog', 'assistant', 'offers'].includes(page) ? (
                <Button onClick={newOffer}>
                  <PlusIcon />
                  Ofertă nouă
                </Button>
              ) : isAch && achBoot?.me.can.edit && page !== 'ach-settings' ? (
                <Button
                  onClick={() =>
                    focusTo(page === 'ach-orders' ? null : navigate, 'ach-orders', { newOrder: {} })
                  }
                >
                  <PlusIcon />
                  Comandă nouă
                </Button>
              ) : isAdmin &&
                !isAch &&
                !isDocs &&
                !['team', 'email', 'negotiations', 'verify'].includes(page) ? (
                <div className="heading-actions">
                  {viewingHistory ? (
                    <Button
                      onClick={() => {
                        (setCloneName(data.nextRevisionName || nextPolicyEditionName(data.editions)),
                          setEditionDialog('clone'));
                      }}
                    >
                      <CopyIcon />
                      Revizie nouă
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        disabled={!dirty || busy}
                        onClick={() => {
                          (clearDraft(data.user.id, data.edition.id),
                            (dirtyRef.current = false),
                            setDirty(false),
                            loadData());
                        }}
                      >
                        Renunță
                      </Button>
                      <Button disabled={!dirty || busy} onClick={saveEdition}>
                        {busy ? <LoaderCircleIcon className="spin" /> : <SaveIcon />}
                        Salvează modificările
                      </Button>
                    </>
                  )}
                </div>
              ) : null}
            </div>
            {draftOffer && (
              <div className="draft-banner" role="status" data-draft-banner>
                <div>
                  <b>Modificări nesalvate găsite în acest browser</b>
                  <span>
                    {'Ediția „' +
                      (draftOffer.name || data.edition?.name || '') +
                      '”, ' +
                      new Date(draftOffer.savedAt).toLocaleString('ro-RO', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      }) +
                      '. ' +
                      (draftOffer.current
                        ? 'Sesiunea s-a întrerupt sau pagina s-a închis înainte de salvare.'
                        : 'Ediția a fost salvată între timp, așa că această copie nu se mai poate aplica.')}
                  </span>
                </div>
                {draftOffer.current && <Button onClick={restoreDraft}>Restaurează modificările</Button>}
                <Button variant="outline" onClick={dropDraft}>
                  Renunță la ele
                </Button>
              </div>
            )}
            {loadError && (
              <div className="error-banner" role="alert">
                {loadError}
                <Button variant="outline" onClick={() => loadData()}>
                  Reîncearcă
                </Button>
              </div>
            )}
            {data.edition &&
              ['versions', 'costs', 'catalog', 'assistant'].includes(page) &&
              (page !== 'catalog' || flowStep > 0) && (
                <div className="edition-strip">
                  <div className="edition-icon">
                    <LayersIcon size={19} />
                  </div>
                  <div>
                    <small>EDIȚIA DE PREȚURI</small>
                    <strong>{data.edition.name}</strong>
                  </div>
                  <SelectField
                    label="Ediția consultată"
                    value={data.edition.id}
                    onChange={(e) => {
                      blockIfDirty() || (setHistoricalConfirmed(false), setEditionId(e));
                    }}
                    options={data.editions
                      .filter((e) => isAdmin || e.status === 'published')
                      .map((e) => ({
                        value: e.id,
                        // 2.18.0: fără prefixul comun, ca revizia să se vadă întreagă în listă.
                        label:
                          e.name.replace(/^Politică comercială\s*·\s*/u, '') +
                          (e.id === data.activeId
                            ? ' · activă'
                            : e.status === 'draft'
                              ? ' · în lucru'
                              : ' · arhivă'),
                      }))}
                  />
                  <span className={'chip ' + (dirty ? 'amber' : '')}>
                    {dirty ? 'Modificări nesalvate' : isPublished ? 'Prețuri păstrate' : 'Ciornă'}
                  </span>
                  {!isPublished && isAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        blockIfDirty() || setEditionDialog('publish');
                      }}
                    >
                      Activează ediția
                      <ArrowUpRightIcon size={14} />
                    </Button>
                  )}
                </div>
              )}
            {isAdmin &&
              workState &&
              viewingHistory &&
              !['catalog', 'assistant', 'offers', 'versions', 'team', 'email', 'clients', 'verify'].includes(
                page,
              ) && (
                <div className="info-note">
                  {'Consulți o versiune păstrată în istoric. '}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      (setEditionId(''), loadData(''));
                    }}
                  >
                    Înapoi la configurarea curentă
                  </Button>
                </div>
              )}
            {data.edition &&
              isPublished &&
              data.edition.id !== data.activeId &&
              ['catalog', 'assistant'].includes(page) && (
                <div className="historical-warning">
                  <b>
                    {'Ai selectat o ediție anterioară: '}
                    {data.edition.name}
                  </b>
                  <label className="check-label">
                    <Checkbox
                      checked={historicalConfirmed}
                      onCheckedChange={(e) => setHistoricalConfirmed(e === true)}
                    />
                    Confirm folosirea acestei ediții pentru oferta curentă
                  </label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      (setEditionId(''), setHistoricalConfirmed(false));
                    }}
                  >
                    Revino la ultima ediție activă
                  </Button>
                </div>
              )}
            {page === 'assistant' && data.edition && (
              <SalesWizard
                key={data.edition.id}
                data={data}
                historicalEdition={historicalConfirmed && data.edition.id !== data.activeId}
                onStage={(e, t) => {
                  (setFlowStep(2),
                    setOfferKind('mixed'),
                    setPriceSources(
                      Object.fromEntries(
                        t.map((e) => [
                          e.id,
                          {
                            name: e.description,
                            price: e.oldPrice,
                            currency: e.oldCurrency || null,
                            unit: e.oldUnit || null,
                            vatMode: e.oldVatMode || null,
                            vatRate: e.oldVatRate,
                            unitsPerOfferUnit: e.sourceUnitsPerOfferUnit,
                            offerUnit: e.unit,
                          },
                        ]),
                      ),
                    ),
                    setCtx({
                      ...e,
                      quantity: 1e3,
                    }),
                    setBasket(Object.fromEntries(t.map((e) => [e.id, e.quantity]))),
                    setUnits(Object.fromEntries(t.map((e) => [e.id, e.unit]))),
                    setPacks(
                      Object.fromEntries(t.filter((e) => e.packaging).map((e) => [e.id, e.packaging])),
                    ),
                    setEditionId(data.edition.id),
                    setParentOfferId(null),
                    setCustomer(''),
                    setTitle('Listă de prețuri'),
                    setNotes(''),
                    setCommercial({
                      ...createEmptyQuoteDetails(),
                      deliveryCity: localities.find((t) => t.id === e.locality)?.name || '',
                    }),
                    setPage('catalog'),
                    (previewKeyRef.current = ''),
                    toast.success(
                      'Selecția verificată este în ofertă. Verifică lista și condițiile comerciale.',
                    ));
                }}
              />
            )}
            {page === 'assistant' && !data.edition && (
              <section className="panel panel-pad">
                <h2>Nicio ediție activă</h2>
                <p>Administratorul trebuie să activeze politica comercială înainte de ofertare.</p>
              </section>
            )}
            {page === 'purchases' && workState && (
              <PurchasePage state={workState} edit={editState} locked={viewingHistory} go={navigate} />
            )}
            {page === 'flexible' && workState && (
              <FlexiblePage state={workState} edit={editState} locked={viewingHistory} go={navigate} />
            )}
            {page === 'overview' && workState && (
              <PortalRequestsCard
                key={'prq:' + (portalReq?.id || '')}
                active={portalReq?.id}
                onOffer={offerPortalRequest}
              />
            )}
            {page === 'overview' && workState && (
              <OverviewPage
                state={workState}
                edit={editState}
                locked={viewingHistory}
                go={(id, sub) => (sub ? focusTo(navigate, id, sub) : navigate(id))}
                items={navItems.filter((e) =>
                  e.ach
                    ? achRole && (!e.achAdmin || achRole === 'admin')
                    : e.docs
                      ? !!docsRole
                      : !moduleOnly && (!e.admin || isAdmin),
                )}
                summary={{
                  activeName: data.editions?.find((x) => x.id === data.activeId)?.name,
                  quotes: data.quotes?.length,
                  negotiated: data.quotes?.filter((q) => +q.negotiated).length,
                  clients: data.clients?.length,
                  clientsToFix: data.clients?.filter((c) => c.offerIssues?.length).length,
                  ach: achBoot?.counts,
                }}
              />
            )}
            {page === 'expenses' && workState && (
              <ExpensesPage
                state={workState}
                edit={editState}
                locked={viewingHistory}
                advanced={advanced}
                go={navigate}
              />
            )}
            {page === 'machines' && workState && (
              <MachinesPage
                state={workState}
                edit={editState}
                locked={viewingHistory}
                advanced={advanced}
                go={navigate}
              />
            )}
            {page === 'catalog' && data.edition && (
              <PortalRequestsCard
                key={'prq' + workbenchKey + ':' + (portalReq?.id || '')}
                active={portalReq?.id}
                onOffer={offerPortalRequest}
              />
            )}
            {page === 'catalog' &&
              (data.edition ? (
                <PriceListWorkbench
                  key={workbenchKey}
                  kind={offerKind}
                  setKind={setOfferKind}
                  products={workbenchProducts}
                  segmentPrices={segmentPrices}
                  data={data}
                  isAdmin={isAdmin}
                  locked={isPublished}
                  busy={busy}
                  dirty={dirty}
                  historicalConfirmed={historicalConfirmed}
                  step={flowStep}
                  setStep={setFlowStep}
                  special={special}
                  setSpecial={setSpecial}
                  ctx={ctx}
                  setCtx={setCtx}
                  localities={localities}
                  basket={basket}
                  setBasket={setBasket}
                  packs={packs}
                  setPacks={setPacks}
                  setUnits={setUnits}
                  customer={customer}
                  setCustomer={setCustomer}
                  title={title}
                  setTitle={setTitle}
                  validUntil={validUntil}
                  setValidUntil={setValidUntil}
                  notes={notes}
                  setNotes={setNotes}
                  commercial={commercial}
                  updateCommercial={updateCommercial}
                  preview={previewQuote}
                  save={saveQuote}
                  go={navigate}
                  sources={priceSources}
                  onReoffer={(e) => runBusy(async () => reofferLatest(await apiCall('quote/' + e)))}
                  client={currentClient}
                  onSelectClient={(c) => runBusy(async () => pickClient(c))}
                  clientFile={parentOfferId && ctx.clientId ? clientFile : null}
                  onCreateClient={() => setClientForm({ client: null })}
                  onOpenClient={(c) =>
                    runBusy(async () => setClientForm({ client: (await apiCall('client/' + c.id)).client }))
                  }
                  flexCatalog={data.flexCatalog}
                  onAddFlex={() => setFlexDialog({})}
                  onEditFlex={(key) =>
                    setFlexDialog({
                      key,
                      ...configs[key],
                      unit: units[key] ?? configs[key]?.unit,
                      quantity: basket[key] ?? configs[key]?.quantity,
                    })
                  }
                  onRemoveFlex={removeFlexItem}
                  recipes={offerRecipes}
                  onAddRecipe={addRecipeLine}
                  canNegotiate={!!data.user?.canNegotiate}
                  negotiated={negotiated}
                  setNegotiated={setNegotiated}
                  checkNegotiation={checkNegotiation}
                />
              ) : (
                <EmptyState className="empty-state">
                  <ArchiveIcon />
                  <h2>Nicio ediție activă</h2>
                  <p>Administratorul trebuie să activeze ediția de prețuri.</p>
                </EmptyState>
              ))}
            {page === 'transfer' && isAdmin && (
              <TransferPage
                dirty={dirty}
                laptop={laptop}
                edition={{
                  editions: data.editions,
                  openEdition: data.edition,
                  workingId: data.workingId,
                  state: workState,
                  viewingHistory,
                  onImport: importEditionState,
                }}
                onImported={async () => {
                  ((dirtyRef.current = false),
                    setDirty(false),
                    setEditionId(''),
                    setBasket({}),
                    setPacks({}),
                    setUnits({}),
                    setPriceSources({}),
                    setOpenOffer(null),
                    setHistoricalConfirmed(false),
                    await loadData('', ctx, 'transfer'));
                }}
              />
            )}
            {page === 'accounts' && isAdmin && (
              <AccountsPage
                userId={data.user.id}
                go={(id, sub) => (sub ? focusTo(navigate, id, sub) : navigate(id))}
                onSelfChange={loadData}
              />
            )}
            {page === 'email' && isAdmin && <EmailSettingsPage />}
            {page === 'verify' && isAdmin && (
              <VerifyPage
                editionId={data.edition?.id}
                state={dirty ? null : data.state}
                onOpen={(l) =>
                  l.kind === 'offer'
                    ? openOfferById(l.id)
                    : l.kind === 'products'
                      ? focusTo(navigate, 'costs', { productIds: l.ids, label: l.name })
                      : l.kind === 'policy'
                        ? focusTo(navigate, 'policies', { tab: l.tab, family: l.family })
                        : l.kind === 'product'
                          ? focusTo(navigate, 'costs', { productId: l.id })
                          : l.kind === 'client'
                            ? focusTo(navigate, 'clients', { clientId: l.id })
                            : // 2.23.0: utilajul, familia de utilaje sau familia flexibilă (Utilaje / Ambalaje flexibile).
                              l.kind === 'machine' || l.kind === 'machineGroup'
                              ? focusTo(
                                  navigate,
                                  'machines',
                                  l.kind === 'machine' ? { machineId: l.id } : { groupId: l.id },
                                )
                              : l.kind === 'flexFamily'
                                ? focusTo(navigate, 'flexible', { familyId: l.id })
                                : focusTo(navigate, l.kind === 'ach-order' ? 'ach-orders' : 'ach-products', {
                                    id: l.id,
                                  })
                }
              />
            )}
            {page === 'analysis' && workState && (
              <CostAnalysisPage
                go={navigate}
                state={workState}
                edit={editState}
                locked={viewingHistory}
                context={ctx}
                setContext={setCtx}
                onFormula={openFormula}
                onOffer={(e) => {
                  blockIfDirty() ||
                    (setFlowStep(2),
                    setPacks((t) => ({
                      ...t,
                      [e]: ctx.packaging ?? defaultPackagingMode(workState.products.find((t) => t.id === e)),
                    })),
                    addToBasket(e),
                    setCommercial((e) => ({
                      ...e,
                      deliveryCity: localities.find((e) => e.id === ctx.locality)?.name || e.deliveryCity,
                    })),
                    setEditionId(data.edition.id),
                    setPage('catalog'));
                }}
              />
            )}
            {page === 'costs' && workState && (
              <ProductsPage
                onFormula={openFormula}
                state={workState}
                edit={editState}
                locked={viewingHistory}
                context={ctx}
                advanced={advanced}
                go={navigate}
              />
            )}
            {page === 'preforms' && workState && (
              <PreformsPage
                context={ctx}
                state={workState}
                edit={editState}
                locked={viewingHistory}
                advanced={advanced}
                go={navigate}
              />
            )}
            {page === 'policies' && workState && (
              <CommercialPoliciesPage
                state={workState}
                edit={editState}
                locked={viewingHistory}
                advanced={advanced}
              />
            )}
            {page === 'clients' && (
              <ClientsPage
                data={data}
                isAdmin={isAdmin}
                onNewOffer={(c) => startClientOffer(c)}
                onAddProducts={(c, products) => startClientOffer(c, products)}
                onOfferRequest={startRequestOffer}
                onOpenOffer={openOfferById}
                onReloadData={refreshClients}
              />
            )}
            {isAch && achRole && (
              <ProcurementPage
                key={page + ':' + achKey}
                page={page}
                boot={achBoot}
                refreshBoot={refreshAch}
                go={navigate}
              />
            )}
            {isDocs && docsRole && (
              <DocsPage
                key={page + ':' + achKey}
                page={page}
                boot={docsBoot}
                refreshBoot={refreshDocs}
                go={navigate}
              />
            )}
            {docsOnly && !docsRole && (
              <section className="panel">
                <EmptyState className="empty-state">
                  <ArchiveIcon />
                  <h2>Contul nu are acces</h2>
                  <p>Administratorul ți-a oprit accesul la Documente. Cere-i un rol dacă ai nevoie de el.</p>
                </EmptyState>
              </section>
            )}
            {achOnly && !achRole && (
              <section className="panel">
                <EmptyState className="empty-state">
                  <ArchiveIcon />
                  <h2>Contul nu are acces</h2>
                  <p>Administratorul ți-a oprit accesul la Achiziții. Cere-i un rol dacă ai nevoie de el.</p>
                </EmptyState>
              </section>
            )}
            {page === 'negotiations' && isAdmin && (
              <NegotiationsPage onOpenOffer={openOfferById} go={navigate} />
            )}
            {page === 'offers' && (
              <section className="panel">
                <ListHeader
                  icon={ArchiveIcon}
                  tone="brand"
                  title="Istoricul ofertelor"
                  count={
                    data.quotes.filter((e) =>
                      `${e.customer} ${e.title} ${e.number} ${e.edition_name || ''}`
                        .toLocaleLowerCase('ro')
                        .includes(offerSearch.toLocaleLowerCase('ro')),
                    ).length
                  }
                  unit={['ofertă', 'oferte']}
                  sort="data emiterii, cele mai noi sus"
                >
                  <Input
                    className="rec-search"
                    aria-label="Caută client în istoric"
                    placeholder="Caută client, ofertă sau număr…"
                    value={offerSearch}
                    onChange={(e) => setOfferSearch(e.target.value)}
                  />
                </ListHeader>
                {data.quotes.length ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client / ofertă</TableHead>
                        <TableHead>Categorie</TableHead>
                        <TableHead>Revizia politicii</TableHead>
                        <TableHead>Data emiterii</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.quotes
                        .filter((e) =>
                          `${e.customer} ${e.title} ${e.number} ${e.edition_name || ''}`
                            .toLocaleLowerCase('ro')
                            .includes(offerSearch.toLocaleLowerCase('ro')),
                        )
                        .map((e) => (
                          <TableRow key={e.id}>
                            <TableCell>
                              {e.customer ? <b>{e.customer}</b> : <b className="muted">Fără client</b>}
                              <small className="cell-small">
                                {e.title}
                                {' · '}
                                {e.number}
                                {e.parent_id ? ' · revizie' : ''}
                                {e.orders ? ' · comandă confirmată' : ''}
                              </small>
                              {+e.negotiated > 0 && <span className="chip amber">preț negociat</span>}
                            </TableCell>
                            <TableCell>{segmentNames[e.segment]}</TableCell>
                            <TableCell>
                              <small className="cell-small">{e.edition_name || '—'}</small>
                            </TableCell>
                            <TableCell>{formatDateRo(e.created_at)}</TableCell>
                            <TableCell className="num">
                              <div className="row-actions">
                                <Button variant="outline" size="sm" onClick={() => openOfferById(e.id)}>
                                  Deschide
                                  <ArrowUpRightIcon size={15} />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    runBusy(async () => reofferLatest(await apiCall('quote/' + e.id)))
                                  }
                                >
                                  Reofertează
                                </Button>
                                {e.customer && (
                                  <Button
                                    variant={e.orders ? 'ghost' : 'outline'}
                                    size="sm"
                                    onClick={() =>
                                      runBusy(async () => setConfirmOffer(await apiCall('quote/' + e.id)))
                                    }
                                  >
                                    {e.orders ? 'Altă comandă' : 'Confirmă comanda'}
                                  </Button>
                                )}
                                {isAdmin && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    aria-label={'Șterge oferta ' + e.number}
                                    title={
                                      e.orders
                                        ? 'Are comandă confirmată: nu se poate șterge'
                                        : 'Șterge oferta'
                                    }
                                    disabled={!!e.orders}
                                    onClick={() =>
                                      setDeleteOffer({
                                        id: e.id,
                                        number: e.number,
                                        customer: e.customer,
                                        orders: e.orders,
                                      })
                                    }
                                  >
                                    <Trash2Icon size={15} />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                ) : (
                  <EmptyState className="empty-state">
                    <FileTextIcon />
                    <h2>Prima ofertă începe în catalog</h2>
                    <p>
                      Selectează produsele și salvează oferta. O vei regăsi aici cu prețurile de la emitere.
                    </p>
                    <Button onClick={() => setPage('catalog')}>
                      Deschide catalogul
                      <ArrowRightIcon size={16} />
                    </Button>
                  </EmptyState>
                )}
              </section>
            )}
            {page === 'versions' && workState && (
              <>
                {data.activeId && (
                  <div className="active-edition-note" role="status">
                    <CircleCheckIcon size={18} />
                    <div>
                      <b>
                        {'Ediție activă pentru agenți: '}
                        {data.editions.find((e) => e.id === data.activeId)?.name || 'Politica publicată'}
                      </b>
                      <p>
                        {
                          'Colegii reîncarcă aceeași adresă și intră în Prețuri & ofertare. Ciorna pentru modificări este separată de ediția activă.'
                        }
                      </p>
                    </div>
                  </div>
                )}
                {!viewingHistory && (
                  <div className="panel panel-pad mb-5">
                    <Field label="Numele ediției în lucru">
                      <Input
                        value={editionName}
                        onChange={(e) => {
                          (setEditionName(e.target.value), setDirty(true));
                        }}
                      />
                    </Field>
                  </div>
                )}
                <div className="versions-intro">
                  <div>
                    <h2>Un preț nou. Un istoric păstrat.</h2>
                    <p>
                      Salvarea modificărilor de cost creează o revizie nouă. Completarea catalogului păstrează
                      numele reviziei. După ziua 20, denumirea propusă folosește luna următoare.
                    </p>
                    <p>
                      „Activează” alege revizia de pe care se ofertează; clienții ofertați primesc automat
                      revizia ofertei (și pe e-mail). „Șterge” elimină revizia și ofertele făcute pe ea.
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      blockIfDirty() ||
                        (setCloneName(data.nextRevisionName || nextPolicyEditionName(data.editions)),
                        setEditionDialog('clone'));
                    }}
                  >
                    <PlusIcon />
                    Creează revizie
                  </Button>
                </div>
                <ReofferQueueNote reloadKey={reofferResult ? 1 : 0} onSend={setReofferResult} />
                <section className="panel">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ediție</TableHead>
                        <TableHead>Stare</TableHead>
                        <TableHead>Actualizată</TableHead>
                        <TableHead>Acțiuni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.editions.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell>
                            <b>{e.name}</b>
                            <small className="cell-small">
                              {e.parent_id ? 'Revizie derivată dintr-o ediție anterioară' : 'Ediție inițială'}
                            </small>
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                'status-pill ' +
                                (e.id === data.activeId ? 'green' : e.status === 'draft' ? 'amber' : '')
                              }
                            >
                              {e.id === data.activeId
                                ? 'Activă'
                                : e.id === data.workingId && e.status === 'draft'
                                  ? 'În lucru'
                                  : e.status === 'draft'
                                    ? 'Ciornă anterioară'
                                    : 'Arhivă'}
                            </span>
                          </TableCell>
                          <TableCell>{formatDateRo(e.updated_at)}</TableCell>
                          <TableCell>
                            <div className="row-actions versions-actions">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  blockIfDirty() || (setEditionId(e.id), setPage('costs'));
                                }}
                              >
                                Consultă
                              </Button>
                              {e.id !== data.edition.id ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    runBusy(async () => {
                                      (setCompareData(
                                        await apiCall(
                                          `data?edition=${e.id}&county=${ctx.county}&segment=${ctx.segment}&delivery=${ctx.delivery}`,
                                        ),
                                      ),
                                        setEditionDialog('compare'));
                                    })
                                  }
                                >
                                  Compară
                                </Button>
                              ) : (
                                <span className="row-action-gap" />
                              )}
                              {isAdmin && e.id !== data.activeId ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  data-activate={e.name}
                                  onClick={() => blockIfDirty() || setRevAct(e)}
                                >
                                  Activează
                                </Button>
                              ) : isAdmin ? (
                                <span className="row-action-gap active-mark">de pe ea se ofertează</span>
                              ) : null}
                              {isAdmin && data.editions.length > 1 && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="danger-text"
                                  data-delete={e.name}
                                  onClick={() => blockIfDirty() || setRevDel(e)}
                                >
                                  Șterge
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </section>
                <section className="panel source-note">
                  <h3>Cum se păstrează prețurile</h3>
                  <p>
                    Fiecare ediție păstrează catalogul, cursul valutar, costurile și politica comercială.
                    Editezi ciorna, iar după activare continui într-o revizie nouă.
                  </p>
                  <p>
                    Ofertele deja emise își păstrează produsele, cantitățile și prețurile de la emitere.
                    Produsele cu date incomplete rămân indisponibile pentru ofertare.
                  </p>
                </section>
              </>
            )}
            {page === 'team' && isAdmin && (
              <>
                <div className="section-actions">
                  <p className="muted">
                    Agenții văd prețurile comerciale și propriile oferte. Administratorii gestionează
                    costurile, formulele și politicile.
                  </p>
                  <Button
                    onClick={() => {
                      (setNewUser({
                        username: '',
                        password: '',
                        name: '',
                        role: 'agent',
                      }),
                        setEditionDialog('account'));
                    }}
                  >
                    <PlusIcon />
                    Adaugă utilizator
                  </Button>
                </div>
                <section className="panel">
                  <div className="panel-title">
                    <h2>Echipa ELECTRIC</h2>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nume / utilizator</TableHead>
                        <TableHead>Rol</TableHead>
                        <TableHead>Preț negociat</TableHead>
                        <TableHead>Achiziții</TableHead>
                        <TableHead>Documente</TableHead>
                        <TableHead>Stare</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {team?.users.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell>
                            <b>{e.name}</b>
                            <small className="cell-small">{e.username}</small>
                          </TableCell>
                          <TableCell>{e.role === 'admin' ? 'Administrator' : 'Agent'}</TableCell>
                          <TableCell>
                            {e.role === 'admin' ? (
                              <small className="cell-small">Da (administrator)</small>
                            ) : (
                              <label className="check-inline">
                                <input
                                  type="checkbox"
                                  aria-label={'Poate negocia prețul sub politică: ' + e.name}
                                  checked={!!team?.negotiators?.includes(e.id)}
                                  onChange={(t) => {
                                    let on = t.target.checked;
                                    runBusy(async () => {
                                      (await apiCall('users/negotiator', { id: e.id, enabled: on }),
                                        setTeam(await apiCall('users')),
                                        toast.success(
                                          on
                                            ? e.name + ' poate negocia prețul sub politica comercială.'
                                            : 'Dreptul de negociere a fost retras.',
                                        ));
                                    });
                                  }}
                                />
                                Poate negocia sub politică
                              </label>
                            )}
                          </TableCell>
                          <TableCell>
                            <button
                              type="button"
                              className="ach-link team-ach"
                              onClick={() => setAchRoleUser(e)}
                            >
                              {achRoleSummary(team, e)}
                            </button>
                          </TableCell>
                          <TableCell>
                            <button
                              type="button"
                              className="ach-link team-ach"
                              onClick={() => setDocsRoleUser(e)}
                            >
                              {docsRoleSummary(team, e)}
                            </button>
                          </TableCell>
                          <TableCell>
                            <span className={'status-pill ' + (e.active ? 'green' : '')}>
                              {e.active ? 'Activ' : 'Dezactivat'}
                            </span>
                          </TableCell>
                          <TableCell className="num">
                            <div className="row-actions">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  (setPasswordReset({
                                    id: e.id,
                                    name: e.name,
                                    password: '',
                                  }),
                                    setEditionDialog('reset'));
                                }}
                              >
                                Parolă nouă
                              </Button>
                              {e.id !== data.user.id && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    runBusy(async () => {
                                      (await apiCall('users/update', {
                                        id: e.id,
                                        active: !e.active,
                                      }),
                                        setTeam(await apiCall('users')),
                                        toast.success('Accesul a fost actualizat.'));
                                    })
                                  }
                                >
                                  {e.active ? 'Dezactivează' : 'Activează'}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </section>
                {docsRoleUser && (
                  <DocsRoleDialog
                    user={docsRoleUser}
                    team={team}
                    onClose={() => setDocsRoleUser(null)}
                    onSaved={async () => {
                      setDocsRoleUser(null);
                      setTeam(await apiCall('users'));
                      docsRoleUser.id === data.user.id && loadData();
                    }}
                  />
                )}
                {achRoleUser && (
                  <ProcurementRoleDialog
                    user={achRoleUser}
                    team={team}
                    onClose={() => setAchRoleUser(null)}
                    onSaved={async () => {
                      setAchRoleUser(null);
                      setTeam(await apiCall('users'));
                      achRoleUser.id === data.user.id && loadData();
                    }}
                  />
                )}
                <section className="panel audit-panel">
                  <div className="panel-title">
                    <h2>Activitate recentă</h2>
                  </div>
                  {team?.audit.length ? (
                    // 2.18.0: ultimele 20 de operațiuni; restul la cerere. Codurile interne se arată în română.
                    [team.audit.slice(0, 20), team.audit.slice(20)].map(
                      (part, k) =>
                        part.length > 0 &&
                        React.createElement(
                          k ? 'details' : React.Fragment,
                          k ? { key: k, className: 'audit-more' } : { key: k },
                          k ? <summary>Încă {part.length} operațiuni</summary> : null,
                          <div className="audit-list">
                            {part.map((e, t) => (
                              <div key={t}>
                                <span className="audit-dot" />
                                <div>
                                  <b>{e.action}</b>
                                  <p>{auditText(e.detail)}</p>
                                </div>
                                <small>
                                  {e.name}
                                  <br />
                                  {formatDateRo(e.created_at)}
                                </small>
                              </div>
                            ))}
                          </div>,
                        ),
                    )
                  ) : (
                    <EmptyState className="empty-state">
                      <RotateCcwClockIcon />
                      <p>Operațiunile de administrare și ofertele emise vor apărea aici.</p>
                    </EmptyState>
                  )}
                </section>
              </>
            )}
            {dirty && isAdmin && (
              <div className="save-dock">
                <div>
                  <b>Ai modificări nesalvate</b>
                  <span>
                    {costChanged
                      ? 'La salvare: ' +
                        (editionName === data.edition.name
                          ? data.nextRevisionName || nextPolicyEditionName(data.editions)
                          : editionName)
                      : 'Completarea catalogului păstrează numele reviziei. Publicarea pentru agenți este separată.'}
                  </span>
                </div>
                <Button disabled={busy} onClick={saveEdition}>
                  {busy ? <LoaderCircleIcon className="spin" /> : <SaveIcon size={17} />}
                  Salvează modificările
                </Button>
              </div>
            )}
          </main>
        </SidebarInset>
        <BatchPriceListDialog
          result={batchResult}
          onClose={() => setBatchResult(null)}
          onOpen={(e) => {
            (setBatchResult(null), setOpenOffer(e));
          }}
          busy={busy}
          canSave={
            isPublished &&
            !dirty &&
            (data.edition?.id === data.activeId || historicalConfirmed) &&
            Object.keys(batchSelectionRef.current?.selection || {}).every(
              (e) => catalogProducts.find((t) => t.id === e)?.price.ok,
            )
          }
          onSave={() => saveQuote(batchSelectionRef.current?.segments, batchSelectionRef.current?.selection)}
        />
        <SessionGuard
          active={loggedIn && !!data}
          user={data?.user}
          onRelogin={() =>
            toast.success(
              dirtyRef.current
                ? 'Te-ai autentificat din nou. Modificările nesalvate sunt pe ecran: apasă „Salvează modificările”.'
                : 'Te-ai autentificat din nou.',
            )
          }
          onLeave={() => {
            dirtyRef.current &&
              workState &&
              data?.edition &&
              writeDraft(data.user.id, data.edition.id, {
                savedAt: new Date().toISOString(),
                editionId: data.edition.id,
                revision: data.edition.revision,
                name: editionName,
                state: workState,
              });
            ((dirtyRef.current = false), window.location.reload());
          }}
        />
        <OfferPreviewDialog
          offer={openOffer}
          onClose={() => setOpenOffer(null)}
          onRevise={(o) => runBusy(async () => reofferLatest(o))}
          onConfirm={(o) => setConfirmOffer(o)}
          isAdmin={isAdmin}
          onDelete={(o) =>
            setDeleteOffer({
              id: o.id,
              number: o.number,
              customer: o.customer,
              orders: o.orders?.length || 0,
            })
          }
        />
        <Dialog open={!!deleteOffer} onOpenChange={(v) => !v && setDeleteOffer(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ștergi oferta {deleteOffer?.number}?</DialogTitle>
              <DialogDescription>{deleteOffer?.customer || 'Fără client'}</DialogDescription>
            </DialogHeader>
            {deleteOffer?.orders > 0 ? (
              <p className="info-note">Oferta are o comandă confirmată: nu se poate șterge.</p>
            ) : (
              <p className="help-text">
                Oferta dispare din istoric, din dosarul clientului și din portal. Revizia următoare (dacă
                există) rămâne legată de oferta dinainte. Se păstrează o copie în date.
              </p>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteOffer(null)}>
                Renunță
              </Button>
              <Button
                variant="destructive"
                data-confirm-delete
                disabled={busy || deleteOffer?.orders > 0}
                onClick={() =>
                  runBusy(async () => {
                    let r = await apiCall('quote/' + deleteOffer.id + '/delete', {});
                    (setDeleteOffer(null), setOpenOffer(null), await loadData());
                    toast.success('Oferta ' + r.number + ' a fost ștearsă.');
                  })
                }
              >
                <Trash2Icon />
                Șterge oferta
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <ConfirmOrderDialog
          offer={confirmOffer}
          onClose={() => setConfirmOffer(null)}
          onConfirmed={async () => {
            (setConfirmOffer(null), setOpenOffer(null), await loadData());
          }}
        />
        {data?.flexCatalog && (
          <FlexItemDialog
            catalog={data.flexCatalog}
            open={!!flexDialog}
            initial={flexDialog?.key ? flexDialog : null}
            client={currentClient}
            onClose={() => setFlexDialog(null)}
            onSave={saveFlexItem}
            onUseCatalog={(id, unit, quantity) => {
              // Reperul configurat există în catalog: se ofertează produsul din catalog (fără reper dublat).
              (setBasket((x) => ({ ...x, [id]: quantity || x[id] || ctx.quantity || 1e3 })),
                unit && setUnits((x) => ({ ...x, [id]: unit })),
                flexDialog?.key && removeFlexItem(flexDialog.key),
                (previewKeyRef.current = ''),
                setFlexDialog(null));
              toast.success('Produsul din catalog a fost adăugat în ofertă.');
            }}
          />
        )}
        <ClientForm
          open={!!clientForm}
          client={clientForm?.client}
          counties={data?.counties || []}
          isAdmin={isAdmin}
          onClose={() => setClientForm(null)}
          onSaved={async (c) => {
            setClientForm(null);
            await refreshClients();
            await pickClient(c);
          }}
        />
        <Dialog
          open={!!editionDialog && editionDialog !== 'publish'}
          onOpenChange={(e) => !e && setEditionDialog(null)}
        >
          <DialogContent className={editionDialog === 'compare' ? 'offer-dialog' : ''}>
            <DialogHeader>
              <DialogTitle>
                {
                  {
                    clone: 'Creează o revizie',
                    account: 'Adaugă utilizator',
                    reset: 'Resetează parola',
                    product: 'Adaugă produs',
                    compare: 'Comparație de prețuri',
                  }[editionDialog || '']
                }
              </DialogTitle>
              <DialogDescription>
                {
                  {
                    clone: 'Se copiază catalogul, costurile și politicile ediției selectate.',
                    account: 'Contul permite autentificare cu utilizator și parolă.',
                    reset: 'Sesiunile existente ale utilizatorului vor fi închise.',
                    product: 'Produsul rămâne nevalidat până completezi costurile.',
                    compare: 'Aceleași produse, județ și categorie comercială, între două ediții.',
                  }[editionDialog || '']
                }
              </DialogDescription>
            </DialogHeader>
            {editionDialog === 'clone' && (
              <>
                <Field label="Numele noii ediții">
                  <Input value={cloneName} onChange={(e) => setCloneName(e.target.value)} />
                </Field>
                <Button
                  disabled={busy}
                  onClick={() =>
                    runBusy(async () => {
                      let e = await apiCall('edition/clone', {
                        id: data.edition.id,
                        name: cloneName,
                      });
                      (setEditionDialog(null),
                        setEditionId(e.id),
                        setPage('costs'),
                        toast.success('Revizia a fost creată.'));
                    })
                  }
                >
                  Creează revizia
                </Button>
              </>
            )}
            {editionDialog === 'account' && (
              <form
                onSubmit={(e) => {
                  (e.preventDefault(),
                    runBusy(async () => {
                      (await apiCall('users/create', newUser),
                        setNewUser((e) => ({
                          ...e,
                          password: '',
                        })),
                        setTeam(await apiCall('users')),
                        setEditionDialog(null),
                        toast.success('Contul a fost creat.'));
                    }));
                }}
              >
                <Field label="Nume">
                  <Input
                    required={true}
                    value={newUser.name}
                    onChange={(e) =>
                      setNewUser((t) => ({
                        ...t,
                        name: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Utilizator">
                  <Input
                    required={true}
                    autoComplete="off"
                    data-kind="username"
                    value={newUser.username}
                    onChange={(e) =>
                      setNewUser((t) => ({
                        ...t,
                        username: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Parolă (minimum 12 caractere)">
                  <Input
                    required={true}
                    type="password"
                    minLength={12}
                    autoComplete="new-password"
                    value={newUser.password}
                    onChange={(e) =>
                      setNewUser((t) => ({
                        ...t,
                        password: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Rol">
                  <SelectField
                    value={newUser.role}
                    onChange={(e) =>
                      setNewUser((t) => ({
                        ...t,
                        role: e,
                      }))
                    }
                    options={[
                      {
                        value: 'agent',
                        label: 'Agent de vânzări',
                      },
                      {
                        value: 'admin',
                        label: 'Administrator',
                      },
                    ]}
                  />
                </Field>
                <Button disabled={busy}>Creează contul</Button>
              </form>
            )}
            {editionDialog === 'reset' && (
              <>
                <p>{passwordReset.name}</p>
                <Field label="Parolă nouă">
                  <Input
                    type="password"
                    autoComplete="new-password"
                    value={passwordReset.password}
                    onChange={(e) =>
                      setPasswordReset((t) => ({
                        ...t,
                        password: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Button
                  disabled={busy || passwordReset.password.length < 12}
                  onClick={() =>
                    runBusy(async () => {
                      (await apiCall('users/update', {
                        id: passwordReset.id,
                        password: passwordReset.password,
                      }),
                        setPasswordReset({
                          id: '',
                          name: '',
                          password: '',
                        }),
                        setEditionDialog(null),
                        toast.success('Parola a fost schimbată.'),
                        passwordReset.id === data.user.id &&
                          (setLoggedIn(false), setWorkState(null), setData(null)));
                    })
                  }
                >
                  Schimbă parola
                </Button>
              </>
            )}
            {editionDialog === 'product' && (
              <>
                <Field label="Denumire">
                  <Input
                    data-kind="product"
                    value={newProduct.name}
                    onChange={(e) =>
                      setNewProduct((t) => ({
                        ...t,
                        name: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Familie">
                  <SelectField
                    value={newProduct.family}
                    onChange={(e) =>
                      setNewProduct((t) => ({
                        ...t,
                        family: e,
                        unit: ['pet', 'jars'].includes(e) ? 'buc' : t.unit,
                      }))
                    }
                    options={Object.entries(familyNames).map(([e, t]) => ({
                      value: e,
                      label: t,
                    }))}
                  />
                </Field>
                <Field label="Unitate">
                  <SelectField
                    disabled={['pet', 'jars'].includes(newProduct.family)}
                    value={newProduct.unit}
                    onChange={(e) =>
                      setNewProduct((t) => ({
                        ...t,
                        unit: e,
                      }))
                    }
                    options={['buc', 'kg', 'rolă', 'set'].map((e) => ({
                      value: e,
                      label: e,
                    }))}
                  />
                </Field>
                <Button
                  disabled={!newProduct.name.trim()}
                  onClick={() => {
                    (editState((e) =>
                      e.products.push({
                        id: randomId(),
                        name: newProduct.name,
                        family: newProduct.family,
                        unit: newProduct.unit,
                        neck: '',
                        grams: null,
                        volumeMl: null,
                        preformId: null,
                        capId: (newProduct.family === 'jars' && workState?.caps[0]?.id) || null,
                        model: null,
                        formula: '',
                        machine: '',
                        hourlyOutput: null,
                        energyKw: null,
                        operators: null,
                        packUnits: null,
                        truckUnits: null,
                        packaging: 'manual',
                        packagingCost: null,
                        acquisition: null,
                        materialEurKg: null,
                        retailCap: null,
                        retailHandle: 0,
                        includePallet: false,
                        active: true,
                        reviewed: false,
                        note: '',
                        markup: {},
                      }),
                    ),
                      setEditionDialog(null),
                      setPage('costs'),
                      toast.success('Produs adăugat. Selectează-l în calculator și completează costurile.'));
                  }}
                >
                  Adaugă în catalog
                </Button>
              </>
            )}
            {editionDialog === 'compare' && compareData && (
              <>
                <p className="muted">
                  {compareData.edition.name}
                  {' → '}
                  {data.edition.name}
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produs</TableHead>
                      <TableHead className="num">Ediția comparată</TableHead>
                      <TableHead className="num">Ediția curentă</TableHead>
                      <TableHead className="num">Diferență</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {catalogProducts.map((e) => {
                      let t = compareData.products.find((t) => t.id === e.id);
                      return (
                        <TableRow key={e.id}>
                          <TableCell>
                            {productBaseName(e)}
                            {hasWeightVariants(e) && (
                              <small className="cell-small">
                                {e.neck}
                                {' · '}
                                {formatNumber(e.grams || 0, 2)}
                                {' g'}
                              </small>
                            )}
                          </TableCell>
                          <TableCell className="num">
                            {t?.price.ok ? formatLei(t.price.display) : '—'}
                          </TableCell>
                          <TableCell className="num">
                            {e.price.ok ? formatLei(e.price.display) : '—'}
                          </TableCell>
                          <TableCell className="num">
                            {e.price.ok && t?.price.ok ? formatLei(e.price.display - t.price.display) : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </>
            )}
          </DialogContent>
        </Dialog>
        <PublicationDialog
          open={editionDialog === 'publish'}
          edition={data.edition}
          purchasePending={
            editionDialog === 'publish' && workState
              ? purchasePreview(workState).reduce((n, g) => n + g.rows.length, 0)
              : 0
          }
          onPurchases={() => (setEditionDialog(null), focusTo(navigate, 'purchases', { view: 'preview' }))}
          busy={busy}
          onClose={() => setEditionDialog(null)}
          onReview={() => {
            (setEditionDialog(null), navigate('costs'));
          }}
          onPublish={(o = {}) =>
            runBusy(async () => {
              let r = await apiCall('edition/publish', {
                id: data.edition.id,
                revision: data.edition.revision,
                confirm: true,
                reoffer: o.reoffer !== false,
                mail: o.mail !== false,
              });
              (setEditionDialog(null),
                await loadData(),
                toast.success('Ediția este activă pentru ofertele noi.'),
                r.reoffer && setReofferResult(r));
            })
          }
        />
        {revAct && (
          <ActivateRevisionDialog
            revision={revAct}
            onClose={() => setRevAct(null)}
            onDone={async (r) => {
              (setRevAct(null),
                await loadData(),
                toast.success('Revizia este activă: de pe ea se ofertează.'),
                r.reoffer && setReofferResult(r));
            }}
          />
        )}
        {revDel && (
          <DeleteRevisionDialog
            revision={revDel}
            onClose={() => setRevDel(null)}
            onDone={async () => {
              (setRevDel(null), await loadData());
            }}
          />
        )}
        {reofferResult && (
          <ReofferResultDialog result={reofferResult} onClose={() => setReofferResult(null)} />
        )}
        {/* 2.18.0: pe telefon mesajele stau deasupra barei de acțiuni de jos (Previzualizare, Generează lista). */}
        <Toaster
          richColors={true}
          position="bottom-right"
          mobileOffset={{ bottom: 104, left: 12, right: 12 }}
        />
      </SidebarProvider>
    ) : (
      <div className="auth-layout">
        <section className="auth-brand">
          <div className="auth-identity">
            <div className="brand">
              <img className="brand-logo" src="logo-electric.svg" alt="ELECTRIC" />
              <span>POLITICĂ COMERCIALĂ</span>
            </div>
            <AppVersionBadge />
          </div>
          <div>
            <p className="eyebrow">ELECTRIC SRL</p>
            <h1>
              Fiecare produs.
              <br />
              Fiecare cost.
              <br />
              <span>O ofertă clară.</span>
            </h1>
            <p>
              Un singur loc pentru costuri de producție,
              <br />
              politici comerciale și ofertele echipei.
            </p>
            <div className="auth-pill">
              <ShieldCheckIcon size={18} />
              {' Acces individual · roluri separate'}
            </div>
          </div>
          <footer>Fabricat în România. Din 1990.</footer>
        </section>
        <section className="auth-form">
          <div className="auth-form-inner">
            <div className="auth-icon">
              <LockKeyholeIcon />
            </div>
            <p className="eyebrow">{laptop ? 'PE ACEST LAPTOP · FĂRĂ INTERNET' : 'SPAȚIUL ECHIPEI'}</p>
            <h2>
              {laptop && initialized === false
                ? 'Adu datele de pe server'
                : initialized === false
                  ? 'Activează platforma'
                  : 'Bine ai revenit'}
            </h2>
            <p className="muted">
              {laptop && initialized === false
                ? 'Pe server: Administrare → Export & import → „Exportă copia completă”. Aduci fișierul pe laptop (stick, e-mail) și îl alegi aici.'
                : laptop
                  ? 'Același utilizator și aceeași parolă ca pe server.'
                  : initialized === false
                    ? 'Creează contul administratorului. Ulterior poți adăuga conturile agenților.'
                    : 'Intră în cont pentru a pregăti și consulta ofertele.'}
            </p>
            {laptop && initialized === false ? (
              <div className="laptop-first-run" data-laptop-first-run>
                <CompleteImport firstRun={true} />
              </div>
            ) : initialized === null && !loadError ? (
              <div className="loading-state">
                <LoaderCircleIcon className="spin" />
                Se verifică accesul…
              </div>
            ) : (
              <form onSubmit={submitLogin}>
                {initialized === false && (
                  <>
                    <Field label="Numele administratorului">
                      <Input
                        required={true}
                        value={credentials.name}
                        onChange={(e) =>
                          setCredentials((t) => ({
                            ...t,
                            name: e.target.value,
                          }))
                        }
                        autoComplete="name"
                      />
                    </Field>
                    {!canSetup && (
                      <Field label="Cod de activare">
                        <Input
                          type="password"
                          required={true}
                          value={credentials.token}
                          onChange={(e) =>
                            setCredentials((t) => ({
                              ...t,
                              token: e.target.value,
                            }))
                          }
                        />
                      </Field>
                    )}
                  </>
                )}
                <Field label="Utilizator">
                  <Input
                    required={true}
                    autoComplete="username"
                    placeholder="prenume.nume"
                    value={credentials.username}
                    onChange={(e) =>
                      setCredentials((t) => ({
                        ...t,
                        username: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Parolă" hint={initialized === false ? 'Minimum 12 caractere.' : void 0}>
                  <Input
                    required={true}
                    type="password"
                    minLength={initialized === false ? 12 : void 0}
                    autoComplete={initialized ? 'current-password' : 'new-password'}
                    value={credentials.password}
                    onChange={(e) =>
                      setCredentials((t) => ({
                        ...t,
                        password: e.target.value,
                      }))
                    }
                  />
                </Field>
                {loadError && (
                  <div className="error-banner" role="alert">
                    {loadError}
                  </div>
                )}
                <Button className="w-full" disabled={busy || initialized === null}>
                  {busy ? <LoaderCircleIcon className="spin" /> : <ArrowRightIcon />}
                  {initialized === false ? 'Activează contul administrator' : 'Autentificare'}
                </Button>
              </form>
            )}
            {initialized === true && !laptop && <ForgotPasswordButton />}
            <p className="auth-foot">
              {laptop
                ? 'Datele stau pe acest laptop. Când te întorci, „Exportă copia completă” și o imporți pe server.'
                : initialized
                  ? 'Pentru acces sau resetarea parolei, contactează administratorul ELECTRIC.'
                  : 'Catalogul și costurile devin vizibile după activare.'}
            </p>
          </div>
        </section>
        <Toaster />
      </div>
    )
  );
}

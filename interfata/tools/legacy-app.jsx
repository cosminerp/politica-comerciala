// Reconstituit din ELECTRIC 0.31.0 (cod aplicație), dependențe mapate pe pachete npm.
import * as _ from 'react';
import * as z from 'react/jsx-runtime';
import { toast as F, Toaster as me } from 'sonner';
import { Slot as SlotNS, Dialog as DialogP, AlertDialog as AlertP, Checkbox as CheckP, RadioGroup as RadioP, Select as SelectP, Tabs as TabsP, Tooltip as TipP } from 'radix-ui';
import { clsx as Hf } from 'clsx';
import { twMerge as mm } from 'tailwind-merge';
import { z as Zod, ZodIssueCode as J } from 'zod';
export * from './icons.js';
import * as I from './icons.js';
const { we, Te, Ee, De, Oe, ke, Ae, je, Me, Ne, Pe, Fe, Ie, Le, Re, ze, Be, Ve, He, Ue, We, Ge, Ke, qe, Je, Ye, Xe, Ze, Qe, $e, et, tt, nt, rt, it, at, ot, st, ct, lt, ut, dt, ft, pt, mt, ht, gt, _t, vt, yt, bt, xt } = I;
const At = SlotNS.Root;
const _a = DialogP.Root, Ca = DialogP.Portal, Ta = DialogP.Overlay, ka = DialogP.Content, Pa = DialogP.Title, Ia = DialogP.Description, Ra = DialogP.Close;
const no = AlertP.Root, ro = AlertP.Portal, io = AlertP.Overlay, ao = AlertP.Content, oo = AlertP.Action, so = AlertP.Cancel, co = AlertP.Title, lo = AlertP.Description;
const wo = CheckP.Root, Eo = CheckP.Indicator;
const Su = RadioP.Root, Du = RadioP.Item, ku = RadioP.Indicator;
const Ku = SelectP.Root, Ju = SelectP.Trigger, Xu = SelectP.Value, Zu = SelectP.Icon, ed = SelectP.Portal, nd = SelectP.Content, md = SelectP.Viewport, bd = SelectP.Item, Sd = SelectP.ItemText, wd = SelectP.ItemIndicator, Ed = SelectP.ScrollUpButton, Od = SelectP.ScrollDownButton;
const Qd = TabsP.Root, $d = TabsP.List, ef = TabsP.Trigger;
const Ff = TipP.Provider, If = TipP.Root, Lf = TipP.Trigger, Rf = TipP.Portal, zf = TipP.Content, Bf = TipP.Arrow;
const m_ = Zod.string, h_ = Zod.number, g_ = Zod.boolean, __ = Zod.array, v_ = Zod.object, y_ = Zod.union, b_ = Zod.record, x_ = Zod.literal, S_ = Zod.enum;
/* zip writer */
function y(e) {
  let t = new TextEncoder(),
    n = [],
    r = [],
    i = 0,
    a = (e) => {
      let t = 4294967295;
      for (let n of e) {
        t ^= n;
        for (let e = 0; e < 8; e++) t = (t >>> 1) ^ (t & 1 ? 3988292384 : 0);
      }
      return (t ^ 4294967295) >>> 0;
    };
  for (let o of e) {
    let e = t.encode(o.name),
      s = a(o.bytes),
      c = new Uint8Array(30 + e.length),
      l = new DataView(c.buffer);
    (l.setUint32(0, 67324752, !0),
      l.setUint16(4, 20, !0),
      l.setUint16(6, 2048, !0),
      l.setUint16(12, 33, !0),
      l.setUint32(14, s, !0),
      l.setUint32(18, o.bytes.length, !0),
      l.setUint32(22, o.bytes.length, !0),
      l.setUint16(26, e.length, !0),
      c.set(e, 30),
      n.push(c, o.bytes));
    let u = new Uint8Array(46 + e.length),
      d = new DataView(u.buffer);
    (d.setUint32(0, 33639248, !0),
      d.setUint16(4, 20, !0),
      d.setUint16(6, 20, !0),
      d.setUint16(8, 2048, !0),
      d.setUint16(14, 33, !0),
      d.setUint32(16, s, !0),
      d.setUint32(20, o.bytes.length, !0),
      d.setUint32(24, o.bytes.length, !0),
      d.setUint16(28, e.length, !0),
      d.setUint32(42, i, !0),
      u.set(e, 46),
      r.push(u),
      (i += c.length + o.bytes.length));
  }
  let o = r.reduce((e, t) => e + t.length, 0),
    s = new Uint8Array(22),
    c = new DataView(s.buffer);
  (c.setUint32(0, 101010256, !0),
    c.setUint16(8, e.length, !0),
    c.setUint16(10, e.length, !0),
    c.setUint32(12, o, !0),
    c.setUint32(16, i, !0));
  let l = new Uint8Array(i + o + s.length),
    u = 0;
  for (let e of [...n, ...r, s]) (l.set(e, u), (u += e.length));
  return l;
}
function hm(...e) {
  return mm(Hf(e));
}
var gm = (e) => (typeof e == `boolean` ? `${e}` : e === 0 ? `0` : e),
  _m = Hf,
  vm = (e, t) => (n) => {
    if (t?.variants == null) return _m(e, n?.class, n?.className);
    let { variants: r, defaultVariants: i } = t,
      a = Object.keys(r).map((e) => {
        let t = n?.[e],
          a = i?.[e];
        if (t === null) return null;
        let o = gm(t) || gm(a);
        return r[e][o];
      }),
      o =
        n &&
        Object.entries(n).reduce((e, t) => {
          let [n, r] = t;
          return (r === void 0 || (e[n] = r), e);
        }, {});
    return _m(
      e,
      a,
      t?.compoundVariants?.reduce((e, t) => {
        let { class: n, className: r, ...a } = t;
        return Object.entries(a).every((e) => {
          let [t, n] = e;
          return Array.isArray(n)
            ? n.includes({ ...i, ...o }[t])
            : { ...i, ...o }[t] === n;
        })
          ? [...e, n, r]
          : e;
      }, []),
      n?.class,
      n?.className,
    );
  },
  ym = vm(
    `inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
    {
      variants: {
        variant: {
          default: `bg-primary text-primary-foreground hover:bg-primary/90`,
          destructive: `bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40`,
          outline: `border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50`,
          secondary: `bg-secondary text-secondary-foreground hover:bg-secondary/80`,
          ghost: `hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50`,
          link: `text-primary underline-offset-4 hover:underline`,
        },
        size: {
          default: `h-9 px-4 py-2 has-[>svg]:px-3`,
          xs: `h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3`,
          sm: `h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5`,
          lg: `h-10 rounded-md px-6 has-[>svg]:px-4`,
          icon: `size-9`,
          "icon-xs": `size-6 rounded-md [&_svg:not([class*='size-'])]:size-3`,
          "icon-sm": `size-8`,
          "icon-lg": `size-10`,
        },
      },
      defaultVariants: { variant: `default`, size: `default` },
    },
  );
function H({
  className: e,
  variant: t = `default`,
  size: n = `default`,
  asChild: r = !1,
  ...i
}) {
  return (0, z.jsx)(r ? At : `button`, {
    "data-slot": `button`,
    "data-variant": t,
    "data-size": n,
    className: hm(ym({ variant: t, size: n, className: e })),
    ...i,
  });
}
function bm({ ...e }) {
  return (0, z.jsx)(_a, { "data-slot": `dialog`, ...e });
}
function xm({ ...e }) {
  return (0, z.jsx)(Ca, { "data-slot": `dialog-portal`, ...e });
}
function Sm({ className: e, ...t }) {
  return (0, z.jsx)(Ta, {
    "data-slot": `dialog-overlay`,
    className: hm(
      `fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0`,
      e,
    ),
    ...t,
  });
}
function Cm({ className: e, children: t, showCloseButton: n = !0, ...r }) {
  return (0, z.jsxs)(xm, {
    "data-slot": `dialog-portal`,
    children: [
      (0, z.jsx)(Sm, {}),
      (0, z.jsxs)(ka, {
        "data-slot": `dialog-content`,
        className: hm(
          `fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:max-w-lg`,
          e,
        ),
        ...r,
        children: [
          t,
          n &&
            (0, z.jsxs)(Ra, {
              "data-slot": `dialog-close`,
              className: `absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
              children: [
                (0, z.jsx)(bt, {}),
                (0, z.jsx)(`span`, {
                  className: `sr-only`,
                  children: `Închide`,
                }),
              ],
            }),
        ],
      }),
    ],
  });
}
function wm({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `dialog-header`,
    className: hm(`flex flex-col gap-2 text-center sm:text-left`, e),
    ...t,
  });
}
function Tm({ className: e, showCloseButton: t = !1, children: n, ...r }) {
  return (0, z.jsxs)(`div`, {
    "data-slot": `dialog-footer`,
    className: hm(`flex flex-col-reverse gap-2 sm:flex-row sm:justify-end`, e),
    ...r,
    children: [
      n,
      t &&
        (0, z.jsx)(Ra, {
          asChild: !0,
          children: (0, z.jsx)(H, { variant: `outline`, children: `Închide` }),
        }),
    ],
  });
}
function Em({ className: e, ...t }) {
  return (0, z.jsx)(Pa, {
    "data-slot": `dialog-title`,
    className: hm(`text-lg leading-none font-semibold`, e),
    ...t,
  });
}
function Dm({ className: e, ...t }) {
  return (0, z.jsx)(Ia, {
    "data-slot": `dialog-description`,
    className: hm(`text-sm text-muted-foreground`, e),
    ...t,
  });
}
function Om({
  result: e,
  onClose: t,
  onOpen: n,
  onSave: r,
  busy: i,
  canSave: a,
}) {
  let [o, s] = (0, _.useState)(!1),
    [c, l] = (0, _.useState)(0),
    [u, d] = (0, _.useState)([]);
  (0, _.useEffect)(() => {
    l(0);
    let t = (e?.lists || []).map((e) =>
      e.offer?.pdfBase64
        ? URL.createObjectURL(
            new Blob(
              [
                Uint8Array.from(atob(e.offer.pdfBase64), (e) =>
                  e.charCodeAt(0),
                ),
              ],
              { type: `application/pdf` },
            ),
          )
        : e.offer?.id
          ? `/api/quote/${e.offer.id}/pdf`
          : ``,
    );
    return (
      d(t),
      () =>
        t.forEach((e) => {
          e.startsWith(`blob:`) && URL.revokeObjectURL(e);
        })
    );
  }, [e]);
  let f = e?.lists || [],
    p = f[c],
    m = f.some((e) => e.offer?.id),
    h = f.some((e) => e.error);
  async function g() {
    s(!0);
    try {
      let e = y(
          await Promise.all(
            f
              .filter((e) => e.offer)
              .map(async (e, t) => {
                let n = e.offer,
                  r;
                if (n.pdfBase64)
                  r = Uint8Array.from(atob(n.pdfBase64), (e) =>
                    e.charCodeAt(0),
                  );
                else {
                  let t = await fetch(`/api/quote/${n.id}/pdf`);
                  if (!t.ok)
                    throw Error(`PDF indisponibil pentru ` + e.segmentName);
                  r = new Uint8Array(await t.arrayBuffer());
                }
                return {
                  name: `${e.segment}-${n.id ? n.number : `lista`}.pdf`,
                  bytes: r,
                };
              }),
          ),
        ),
        t = URL.createObjectURL(new Blob([e], { type: `application/zip` })),
        n = document.createElement(`a`);
      ((n.href = t),
        (n.download = `ELECTRIC-liste-preturi.zip`),
        n.click(),
        setTimeout(() => URL.revokeObjectURL(t), 1e3));
    } catch (e) {
      F.error(e.message);
    } finally {
      s(!1);
    }
  }
  return (0, z.jsx)(bm, {
    open: !!e,
    onOpenChange: (e) => !e && t(),
    children: (0, z.jsxs)(Cm, {
      className: `offer-dialog batch-quote-dialog`,
      children: [
        (0, z.jsxs)(wm, {
          children: [
            (0, z.jsx)(Em, {
              children: m
                ? `Listele de prețuri au fost salvate`
                : `Verifică listele de prețuri`,
            }),
            (0, z.jsx)(Dm, {
              children: `Un document separat pentru fiecare categorie de client. Fiecare folosește politica ediției selectate.`,
            }),
          ],
        }),
        (0, z.jsx)(`div`, {
          className: `batch-list-tabs`,
          children: f.map((e, t) =>
            (0, z.jsxs)(
              H,
              {
                size: `sm`,
                variant: c === t ? `default` : `outline`,
                onClick: () => l(t),
                children: [
                  e.segmentName,
                  e.error
                    ? ` · de verificat`
                    : ` · ${e.offer.lines.length} produse`,
                ],
              },
              e.segment,
            ),
          ),
        }),
        p?.error
          ? (0, z.jsx)(`p`, { className: `warning-block`, children: p.error })
          : p?.offer &&
            (0, z.jsxs)(z.Fragment, {
              children: [
                (0, z.jsxs)(`div`, {
                  className: `offer-meta`,
                  children: [
                    (0, z.jsx)(`span`, { children: p.offer.countyName }),
                    (0, z.jsx)(`span`, { children: p.offer.segmentName }),
                    (0, z.jsx)(`span`, { children: p.offer.deliveryName }),
                    (0, z.jsx)(`span`, { children: p.offer.editionName }),
                  ],
                }),
                u[c] &&
                  (0, z.jsx)(`iframe`, {
                    title: `PDF ` + p.segmentName,
                    className: `pdf-preview`,
                    src: u[c] + `#toolbar=0&navpanes=0`,
                  }),
              ],
            }),
        (0, z.jsxs)(Tm, {
          children: [
            (0, z.jsx)(H, {
              variant: `outline`,
              disabled: o || h,
              onClick: g,
              children: o ? `Pregătesc arhiva…` : `Descarcă toate (ZIP)`,
            }),
            (0, z.jsx)(H, {
              variant: `outline`,
              onClick: t,
              children: `Înapoi la selecție`,
            }),
            p?.offer &&
              (0, z.jsx)(H, {
                variant: `outline`,
                asChild: !0,
                children: (0, z.jsxs)(`a`, {
                  href: u[c],
                  target: `_blank`,
                  rel: `noreferrer`,
                  download: p.offer.id
                    ? p.offer.number + `.pdf`
                    : `Lista-` + p.segment + `.pdf`,
                  children: [`Descarcă PDF · `, p.segmentName],
                }),
              }),
            m &&
              p?.offer &&
              (0, z.jsx)(H, {
                onClick: () => n(p.offer),
                children: `Deschide / trimite lista`,
              }),
            !m &&
              (0, z.jsxs)(H, {
                disabled: i || h || !a,
                onClick: r,
                children: [`Salvează toate cele `, f.length, ` liste`],
              }),
          ],
        }),
        h &&
          (0, z.jsx)(`p`, {
            className: `help-text`,
            children: `Rezolvă categoria indicată sau elimin-o din selecție. Lotul se salvează integral, fără liste parțiale.`,
          }),
      ],
    }),
  });
}
var km = (e) =>
    e?.freightMode ??
    (e && (e.id === `alpla` || e.name.trim().toUpperCase() === `ALPLA`)
      ? `included`
      : `unknown`),
  Am = (e) =>
    /^(?:k[öo]ksan)(?:\s*[·,–-]?\s*turcia)?$/i.test(e.name.trim()) ||
    (e.id === `turcia` &&
      /^(?:turcia|kioxan|chioxan|kloxan|kioxa)(?:\s*[·,–-]?\s*turcia)?$/i.test(
        e.name.trim(),
      ))
      ? `Köksan · Turcia`
      : e.name;
function jm(e, t) {
  return {
    id: e + `:` + t,
    preformId: e,
    supplierId: t,
    price: null,
    basis: `kg`,
    currency: `EUR`,
    active: !0,
    inheritShipping: !0,
    freightMode: `unknown`,
    unitsPerBox: null,
    boxesPerPallet: null,
    palletsPerShipment: 52,
    stackLevels: 2,
    freight: null,
    freightCurrency: `EUR`,
  };
}
function Mm(e, t, n) {
  if (
    !e.suppliers.some((e) => e.id === n) ||
    !e.preforms.some((e) => e.id === t)
  )
    throw Error(`Selectează o preformă și un furnizor existent.`);
  e.preformOffers ??= [];
  let r = e.preformOffers.find((e) => e.preformId === t && e.supplierId === n);
  return (r || ((r = jm(t, n)), e.preformOffers.push(r)), r);
}
function Nm(e, t, n, r = ``) {
  let i = n.trim();
  if (!i || i.length > 250)
    throw Error(`Completează denumirea furnizorului (maximum 250 caractere).`);
  if (e.suppliers.length >= 200)
    throw Error(`Poți introduce cel mult 200 de furnizori.`);
  if (
    e.suppliers.some(
      (e) =>
        e.id === t ||
        Am(e).trim().toLocaleLowerCase(`ro`) === i.toLocaleLowerCase(`ro`),
    )
  )
    throw Error(`Furnizorul există deja.`);
  e.suppliers.push({
    id: t,
    name: i,
    country: r.trim(),
    eurKg: null,
    active: !0,
    freightMode: `unknown`,
    freight: null,
    freightCurrency: `EUR`,
    palletsPerShipment: 52,
    stackLevels: 2,
  });
}
function Pm(e, t) {
  if (!e.suppliers.some((e) => e.id === t)) throw Error(`Furnizor inexistent.`);
  let n = new Set(
    (e.preformOffers || [])
      .filter((e) => e.supplierId === t)
      .map((e) => e.preformId),
  );
  for (let r of e.preforms)
    r.preferredSupplierId === t &&
      (n.add(r.id),
      (r.preferredSupplierId = null),
      (r.supplierSelection = `manual`));
  for (let r of e.preforms)
    r.supplierId === t &&
      (n.add(r.id), (r.supplierId = null), (r.eurKg = null));
  let r = (e) =>
      [
        e.neck.replace(/\s/g, ``).toLowerCase(),
        e.grams,
        e.color.replace(/\s/g, ``).toLowerCase(),
      ].join(`:`),
    i = new Set(e.preforms.filter((e) => n.has(e.id)).map(r)),
    a = new Set(e.preforms.filter((e) => i.has(r(e))).map((e) => e.id));
  ((e.preformOffers = e.preformOffers?.filter((e) => e.supplierId !== t)),
    (e.suppliers = e.suppliers.filter((e) => e.id !== t)));
  for (let t of e.products)
    t.preformId && a.has(t.preformId) && (t.reviewed = !1);
}
var Fm = (e) => e.replace(/\s+/g, ``).toUpperCase();
function Im(e, t) {
  return !!e?.standardRates && Object.hasOwn(e.standardRates, Fm(t));
}
var Lm = (e, t) => (Im(e, t) && e?.standardRateBasis?.[Fm(t)]) || `kg`;
function Rm(e, t) {
  return Im(e, t) ? e.standardRates[Fm(t)] : (e?.eurKg ?? null);
}
function zm(e, t, n, r, i) {
  let a = e.suppliers.find((e) => e.id === t);
  if (!a) throw Error(`Furnizor inexistent.`);
  let o = Fm(n);
  if (!o) throw Error(`Alege standardul.`);
  ((a.standardRates ??= {}),
    (a.standardRates[o] = r),
    i && ((a.standardRateBasis ??= {}), (a.standardRateBasis[o] = i)));
}
function Bm(e, t, n) {
  let r = e.suppliers.find((e) => e.id === t);
  if (!r) throw Error(`Furnizor inexistent.`);
  (r.standardRates && delete r.standardRates[Fm(n)],
    r.standardRateBasis && delete r.standardRateBasis[Fm(n)]);
}
function Vm(e, t, n) {
  let r = e.suppliers.find((e) => e.id === t);
  if (!r) throw Error(`Furnizor inexistent.`);
  r.eurKg = n;
}
function Hm(e, t, n, r) {
  let i = Mm(e, t, n);
  i.active = r;
}
function Um(e, t, n) {
  let r = n.priceMode ? n.priceMode === `own` : n.price != null;
  return {
    source: r ? `own` : Im(e, t) ? `standard` : `general`,
    price: r ? n.price : Rm(e, t),
    basis: r ? n.basis : Lm(e, t),
    currency: r ? n.currency : `EUR`,
  };
}
function Wm(e, t, n, r) {
  let i = Mm(e, t, n),
    a = e.preforms.find((e) => e.id === t),
    o = Um(
      e.suppliers.find((e) => e.id === n),
      a.neck,
      i,
    );
  Object.assign(i, {
    priceMode: `own`,
    price: r,
    basis: o.basis,
    currency: o.currency,
  });
}
function Gm(e, t, n) {
  Object.assign(Mm(e, t, n), {
    priceMode: `supplier`,
    price: null,
    basis: `kg`,
    currency: `EUR`,
  });
}
function Km(e, t, n, r, i) {
  let a = Mm(e, t, n),
    o = e.preforms.find((e) => e.id === t),
    s = Um(
      e.suppliers.find((e) => e.id === n),
      o.neck,
      a,
    ),
    c = s.price;
  if (c != null) {
    if (r !== s.basis) {
      if (!(o.grams > 0)) throw Error(`Completează gramajul preformei.`);
      c *= r === `thousand` ? o.grams : 1 / o.grams;
    }
    if (i !== s.currency) {
      if (!(e.config.fx > 0)) throw Error(`Completează cursul EUR/RON.`);
      c *= i === `RON` ? e.config.fx : 1 / e.config.fx;
    }
  }
  Object.assign(a, { priceMode: `own`, price: c, basis: r, currency: i });
}
var qm = (e) => e.supplierSelection === `manual`;
function Jm(e, t, n) {
  let r = e.preforms.find((e) => e.id === t);
  if (!r) throw Error(`Preformă inexistentă.`);
  if (n != null) {
    let t = e.suppliers.find((e) => e.id === n);
    if (!t || t.active === !1) throw Error(`Alege un furnizor activ.`);
    let i = (e) =>
      Fm(e.neck) === Fm(r.neck) &&
      e.grams === r.grams &&
      e.color.replace(/\s/g, ``).toLowerCase() ===
        r.color.replace(/\s/g, ``).toLowerCase();
    if (
      !(e.preformOffers || []).some(
        (t) =>
          t.active &&
          t.supplierId === n &&
          e.preforms.some((e) => e.id === t.preformId && i(e)),
      )
    )
      throw Error(`Acest furnizor nu oferă preforma selectată.`);
  }
  ((r.supplierSelection = n == null ? `auto_max` : `manual`),
    (r.preferredSupplierId = n));
}
var Ym = (e) => e.family === `pet` || e.family === `jars`,
  Xm = (e, t) =>
    Ym(t)
      ? (e.preforms.find((e) => e.id === t.preformId)?.grams ?? null)
      : t.grams,
  Zm = `Asocierea preformei diferă de formula Excel. Verificați gramajul, filetul și accesoriile.`,
  Qm = (e) => e.replaceAll(Zm, ``).trim(),
  $m = (e) => e.toUpperCase().replace(/\s+/g, ``);
function eh(e) {
  let t = $m(e);
  return [`PCO1810`, `PCO1881`, `28/410`].includes(t)
    ? 28
    : t === `BRC38`
      ? 38
      : t === `BRC48`
        ? 48
        : null;
}
function th(e, t) {
  return e.preforms.find((e) => e.id === t.preformId)?.neck || t.neck;
}
function nh(e, t) {
  let n = t && (e.family === `pet` || e.family === `hdpe`),
    r = e.family === `jars` || (n && e.retailCapIncluded !== !1),
    i = n && (e.retailHandleIncluded ?? (e.retailHandle ?? 0) > 0);
  return {
    cap: r,
    handle: i,
    text:
      r && i
        ? `Capac și mâner incluse`
        : r
          ? `Capac inclus`
          : i
            ? `Mâner inclus · capac neinclus`
            : e.family === `pet` || e.family === `hdpe`
              ? `Capac și accesorii neincluse`
              : ``,
  };
}
function rh(e, t) {
  if (!e.retailAccessories) return { cap: t.retailCap, handle: t.retailHandle };
  let n = th(e, t),
    r = eh(n);
  return {
    cap:
      e.retailAccessories.caps.find((e) => $m(e.standard) === $m(n))?.price ??
      null,
    handle: r
      ? (e.retailAccessories.handles.find((e) => e.diameter === r)?.price ??
        null)
      : null,
  };
}
function ih(e) {
  if (e.retailAccessories) return e;
  let t = structuredClone(e),
    n = [...new Set([...t.preforms.map((e) => e.neck), `PCO1881`])],
    r = (e) => {
      let t = e.filter((e) => e != null);
      return t.length ? Math.max(...t) : null;
    };
  t.retailAccessories = {
    version: 1,
    caps: n.map((e) => ({
      standard: e,
      price: r(
        t.products
          .filter(
            (n) =>
              (n.family === `pet` || n.family === `hdpe`) &&
              $m(th(t, n)) === $m(e),
          )
          .map((e) => e.retailCap),
      ),
    })),
    handles: [28, 38, 48].map((e) => ({
      diameter: e,
      price: r(
        t.products
          .filter(
            (n) =>
              (n.family === `pet` || n.family === `hdpe`) && eh(th(t, n)) === e,
          )
          .map((e) => e.retailHandle),
      ),
    })),
  };
  for (let e of t.products)
    ((e.note = Qm(e.note)),
      Ym(e) && ((e.unit = `buc`), (e.grams = Xm(t, e))),
      (e.family === `pet` || e.family === `hdpe`) && (e.reviewed = !1));
  return t;
}
var ah = [
  `ianuarie`,
  `februarie`,
  `martie`,
  `aprilie`,
  `mai`,
  `iunie`,
  `iulie`,
  `august`,
  `septembrie`,
  `octombrie`,
  `noiembrie`,
  `decembrie`,
];
function oh(e, t = new Date()) {
  let n = new Intl.DateTimeFormat(`en-GB`, {
      timeZone: `Europe/Bucharest`,
      year: `numeric`,
      month: `numeric`,
      day: `numeric`,
    }).formatToParts(t),
    r = (e) => Number(n.find((t) => t.type === e).value),
    i = new Date(Date.UTC(r(`year`), r(`month`) - 1 + +(r(`day`) > 20), 1)),
    a = `Politică comercială · ${ah[i.getUTCMonth()]} ${i.getUTCFullYear()} · revizia `;
  return (
    a +
    (e.reduce(
      (e, t) =>
        Math.max(
          e,
          t.name
            .toLocaleLowerCase(`ro-RO`)
            .startsWith(a.toLocaleLowerCase(`ro-RO`))
            ? Number(t.name.slice(a.length).match(/^\d+/)?.[0] || 0)
            : 0,
        ),
      0,
    ) +
      1)
  );
}
function sh(e) {
  return e === void 0
    ? `null`
    : typeof e != `object` || !e
      ? JSON.stringify(e)
      : Array.isArray(e)
        ? `[` + e.map(sh).join(`,`) + `]`
        : `{` +
          Object.keys(e)
            .sort()
            .filter((t) => e[t] !== void 0)
            .map((t) => JSON.stringify(t) + `:` + sh(e[t]))
            .join(`,`) +
          `}`;
}
var ch = (e, t) =>
    Object.fromEntries(Object.entries(e || {}).filter(([e]) => !t.includes(e))),
  lh = [
    `name`,
    `note`,
    `source`,
    `sourceRow`,
    `sourceFile`,
    `warnings`,
    `origins`,
    `code`,
    `serialNumber`,
    `manufacturer`,
    `year`,
    `location`,
    `section`,
    `capabilities`,
    `capacityNote`,
  ],
  uh = (e) => ch(e, lh),
  dh = (e) =>
    e
      .map(uh)
      .sort((e, t) => String(e.id || ``).localeCompare(String(t.id || ``)));
function fh(e, t, n) {
  let r = e.preforms.find((e) => e.id === t.preformId),
    i = Fm(r?.neck || t.neck),
    a = (e.preformOffers || []).filter((e) => e.preformId === t.preformId),
    o = new Set([r?.supplierId, ...a.map((e) => e.supplierId)]),
    s = e.suppliers
      .filter((e) => o.has(e.id))
      .map((e) => {
        let t = Object.entries(e.standardRates || {}).filter(
          ([e]) => Fm(e) === i,
        );
        return {
          ...uh(e),
          standardRates: Object.fromEntries(t),
          standardRateBasis: Object.fromEntries(
            Object.entries(e.standardRateBasis || {}).filter(
              ([e]) => Fm(e) === i,
            ),
          ),
          eurKg: t.length ? null : e.eurKg,
        };
      }),
    c = t.model || e.categories[t.family].model,
    l = { ...e.config, ...e.expenseOverrides?.[t.family] },
    u =
      c === `purchase`
        ? Object.fromEntries(
            [
              `fx`,
              `vat`,
              `rounding`,
              `indirect`,
              `profit`,
              `truckKm`,
              `truckReturn`,
              `tirKm`,
              `tirCapacityFactor`,
              `pallexRate`,
              `unitsPallet`,
            ].map((e) => [e, l[e]]),
          )
        : l,
    d = e.packagingCatalog?.rows.find(
      (e) => e.family === t.family && e.volumeMl === t.volumeMl,
    ),
    f = t.family + `:` + c,
    p = n?.get(f);
  return (
    p ||
      ((p = {
        config: u,
        category: e.categories[t.family],
        counties: dh(e.counties),
        localities: dh(e.localities || []),
        transport: e.transportPolicy,
        quantityPolicies: dh(
          (e.quantityPolicies || []).filter((e) => e.family === t.family),
        ),
        policyOverrides: e.policyOverrides,
      }),
      n?.set(f, p)),
    {
      ...p,
      product: ch(t, [
        ...lh,
        `id`,
        `active`,
        `reviewed`,
        `petGroupId`,
        `petUsual`,
      ]),
      preform: r ? uh(r) : null,
      offers: dh(a),
      suppliers: dh(s),
      cap: uh(e.caps.find((e) => e.id === t.capId)),
      machine: uh((e.machines || []).find((e) => e.id === t.machineId)),
      packaging:
        c === `purchase`
          ? null
          : {
              ...ch(e.packagingCatalog, [`rows`]),
              row: d ? uh(d) : null,
              shrinkGrams: e.config.shrinkGrams,
            },
      retail: [`pet`, `hdpe`].includes(t.family)
        ? {
            caps: e.retailAccessories?.caps.filter(
              (n) => Fm(n.standard) === Fm(th(e, t)),
            ),
            handles: e.retailAccessories?.handles.filter(
              (n) => n.diameter === eh(th(e, t)),
            ),
          }
        : null,
      rules:
        t.productionMode === `auto`
          ? dh((e.productionRules || []).filter((e) => e.family === t.family))
          : [],
      autoMachines:
        t.productionMode === `auto`
          ? dh((e.machines || []).filter((e) => e.families.includes(t.family)))
          : [],
    }
  );
}
function ph(e, t) {
  let n = new Map(e.products.map((e) => [e.id, e])),
    r = new Map(),
    i = new Map(),
    a = new WeakMap(),
    o = (e) => {
      if (e === void 0) return `null`;
      if (typeof e != `object` || !e) return JSON.stringify(e);
      let t = a.get(e);
      if (t !== void 0) return t;
      let n = Array.isArray(e)
        ? `[` + e.map(o).join(`,`) + `]`
        : `{` +
          Object.keys(e)
            .sort()
            .filter((t) => e[t] !== void 0)
            .map((t) => JSON.stringify(t) + `:` + o(e[t]))
            .join(`,`) +
          `}`;
      return (a.set(e, n), n);
    };
  return t.products
    .filter((a) => {
      let s = n.get(a.id);
      return !!s && o(fh(e, s, r)) !== o(fh(t, a, i));
    })
    .map((e) => e.id);
}
function mh(e, t, n) {
  let r = (e) => ({
    config: e.config,
    expenseOverrides: e.expenseOverrides,
    categories: e.categories,
    transportPolicy: e.transportPolicy,
    retailAccessories: e.retailAccessories,
    policyOverrides: e.policyOverrides,
    counties: dh(e.counties),
    localities: dh(e.localities || []),
    quantityPolicies: dh(e.quantityPolicies || []),
  });
  for (let n of [
    `suppliers`,
    `preforms`,
    `preformOffers`,
    `caps`,
    `machines`,
  ]) {
    let r = new Map((e[n] || []).map((e) => [e.id, e]));
    for (let e of t[n] || []) {
      let t = r.get(e.id);
      if (t && sh(uh(t)) !== sh(uh(e))) return !0;
    }
  }
  return sh(r(e)) !== sh(r(t)) || (n ?? ph(e, t)).length > 0;
}
var hh = {
    representative: `Reprezentant`,
    distributor: `Distribuitor`,
    large: `Producător mare`,
    medium: `Producător mediu`,
    small: `Producător mic`,
    retail: `Persoană fizică`,
  },
  gh = {
    pet: `Flacoane PET`,
    jars: `Borcane PET`,
    closures: `Capace & mânere`,
    dosing: `Pompițe & triggere`,
    hdpe: `Flacoane PE`,
    film: `Ambalaje flexibile`,
  },
  U = (e, t = 2) =>
    new Intl.NumberFormat(`ro-RO`, {
      minimumFractionDigits: t,
      maximumFractionDigits: t,
    }).format(e),
  _h = (e, t = 4) => `${U(e, t)} lei`,
  vh = (e) =>
    e
      .replace(/(\d+(?:[.,]\d+)?)\s*ml\b/g, (e, t) => {
        let n = Number(t.replace(`,`, `.`));
        return n >= 1e3
          ? new Intl.NumberFormat(`ro-RO`, { maximumFractionDigits: 3 }).format(
              n / 1e3,
            ) + `L`
          : t + `ml`;
      })
      .replace(/(\d)\s+(mm|L)\b/g, `$1$2`),
  yh = (e) => (/^105\s*mm$/i.test(e.trim()) ? `Borcan 105mm` : vh(e));
async function bh(e, t) {
  let n = await fetch(`/api/` + e, {
      method: t === void 0 ? `GET` : `POST`,
      headers: t === void 0 ? void 0 : { "Content-Type": `application/json` },
      body: t === void 0 ? void 0 : JSON.stringify(t),
      cache: `no-store`,
    }),
    r = await n.json();
  if (!n.ok)
    throw Object.assign(Error(r.error || `Operațiunea nu a reușit.`), {
      status: n.status,
    });
  return r;
}
function xh({ ...e }) {
  return (0, z.jsx)(no, { "data-slot": `alert-dialog`, ...e });
}
function Sh({ ...e }) {
  return (0, z.jsx)(ro, { "data-slot": `alert-dialog-portal`, ...e });
}
function Ch({ className: e, ...t }) {
  return (0, z.jsx)(io, {
    "data-slot": `alert-dialog-overlay`,
    className: hm(
      `fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0`,
      e,
    ),
    ...t,
  });
}
function wh({ className: e, size: t = `default`, ...n }) {
  return (0, z.jsxs)(Sh, {
    children: [
      (0, z.jsx)(Ch, {}),
      (0, z.jsx)(ao, {
        "data-slot": `alert-dialog-content`,
        "data-size": t,
        className: hm(
          `group/alert-dialog-content fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 data-[size=sm]:max-w-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[size=default]:sm:max-w-lg`,
          e,
        ),
        ...n,
      }),
    ],
  });
}
function Th({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `alert-dialog-header`,
    className: hm(
      `grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-6 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]`,
      e,
    ),
    ...t,
  });
}
function Eh({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `alert-dialog-footer`,
    className: hm(
      `flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end`,
      e,
    ),
    ...t,
  });
}
function Dh({ className: e, ...t }) {
  return (0, z.jsx)(co, {
    "data-slot": `alert-dialog-title`,
    className: hm(
      `text-lg font-semibold sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2`,
      e,
    ),
    ...t,
  });
}
function Oh({ className: e, ...t }) {
  return (0, z.jsx)(lo, {
    "data-slot": `alert-dialog-description`,
    className: hm(`text-sm text-muted-foreground`, e),
    ...t,
  });
}
function kh({
  className: e,
  variant: t = `default`,
  size: n = `default`,
  ...r
}) {
  return (0, z.jsx)(H, {
    variant: t,
    size: n,
    asChild: !0,
    children: (0, z.jsx)(oo, {
      "data-slot": `alert-dialog-action`,
      className: hm(e),
      ...r,
    }),
  });
}
function Ah({
  className: e,
  variant: t = `outline`,
  size: n = `default`,
  ...r
}) {
  return (0, z.jsx)(H, {
    variant: t,
    size: n,
    asChild: !0,
    children: (0, z.jsx)(so, {
      "data-slot": `alert-dialog-cancel`,
      className: hm(e),
      ...r,
    }),
  });
}
function jh({ className: e, ...t }) {
  return (0, z.jsx)(wo, {
    "data-slot": `checkbox`,
    className: hm(
      `peer size-4 shrink-0 rounded-[4px] border border-input shadow-xs transition-shadow outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:bg-input/30 dark:aria-invalid:ring-destructive/40 dark:data-[state=checked]:bg-primary`,
      e,
    ),
    ...t,
    children: (0, z.jsx)(Eo, {
      "data-slot": `checkbox-indicator`,
      className: `grid place-content-center text-current transition-none`,
      children: (0, z.jsx)(ke, { className: `size-3.5` }),
    }),
  });
}
function Mh({ className: e, ...t }) {
  let n = _.useRef(null);
  return (
    _.useLayoutEffect(() => {
      let e = n.current;
      if (!e) return;
      let t = e.querySelector(`table`),
        r = t?.tHead,
        i = () => {
          let t = Math.ceil(r?.getBoundingClientRect().height || 0);
          e.style.setProperty(`--table-heading-height`, `${t}px`);
          let n =
            e.scrollHeight > e.clientHeight + 1 ||
            e.scrollWidth > e.clientWidth + 1;
          ((e.tabIndex = n ? 0 : -1), (e.dataset.scrollable = String(n)));
        },
        a = new ResizeObserver(i);
      return (
        a.observe(e),
        t && a.observe(t),
        r && a.observe(r),
        i(),
        () => a.disconnect()
      );
    }, []),
    (0, z.jsx)(`div`, {
      ref: n,
      "data-slot": `table-container`,
      className: `relative w-full overflow-x-auto`,
      role: `region`,
      "aria-label": t[`aria-label`] || `Tabel derulabil`,
      children: (0, z.jsx)(`table`, {
        "data-slot": `table`,
        className: hm(`w-full caption-bottom text-sm`, e),
        ...t,
      }),
    })
  );
}
function Nh({ className: e, ...t }) {
  return (0, z.jsx)(`thead`, {
    "data-slot": `table-header`,
    className: hm(`[&_tr]:border-b`, e),
    ...t,
  });
}
function Ph({ className: e, ...t }) {
  return (0, z.jsx)(`tbody`, {
    "data-slot": `table-body`,
    className: hm(`[&_tr:last-child]:border-0`, e),
    ...t,
  });
}
function W({ className: e, ...t }) {
  return (0, z.jsx)(`tr`, {
    "data-slot": `table-row`,
    className: hm(
      `border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted`,
      e,
    ),
    ...t,
  });
}
function G({ className: e, ...t }) {
  return (0, z.jsx)(`th`, {
    "data-slot": `table-head`,
    className: hm(
      `h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]`,
      e,
    ),
    ...t,
  });
}
function K({ className: e, ...t }) {
  return (0, z.jsx)(`td`, {
    "data-slot": `table-cell`,
    className: hm(
      `p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]`,
      e,
    ),
    ...t,
  });
}
function Fh({
  open: e,
  onClose: t,
  onReview: n,
  onPublish: r,
  edition: i,
  busy: a,
}) {
  let [o, s] = (0, _.useState)(null),
    [c, l] = (0, _.useState)(``),
    [u, d] = (0, _.useState)(!1),
    [f, p] = (0, _.useState)(0);
  return (
    (0, _.useEffect)(() => {
      if ((d(!1), s(null), l(``), !e || !i)) return;
      let t = !0;
      return (
        bh(`edition/readiness`, { id: i.id, revision: i.revision })
          .then((e) => {
            t && s(e);
          })
          .catch((e) => {
            t && l(e.message);
          }),
        () => {
          t = !1;
        }
      );
    }, [e, i?.id, i?.revision, f]),
    (0, z.jsx)(xh, {
      open: e,
      onOpenChange: (e) => !e && t(),
      children: (0, z.jsxs)(wh, {
        className: `publication-dialog`,
        children: [
          (0, z.jsxs)(Th, {
            children: [
              (0, z.jsx)(Dh, { children: `Activează ediția pentru agenți` }),
              (0, z.jsx)(Oh, {
                children: `Verificăm ediția salvată. Produsele gata de ofertare vor fi disponibile agenților. Ofertele deja emise își păstrează prețurile.`,
              }),
            ],
          }),
          c
            ? (0, z.jsxs)(`div`, {
                role: `alert`,
                className: `warning-block`,
                children: [
                  c,
                  (0, z.jsx)(H, {
                    variant: `outline`,
                    size: `sm`,
                    onClick: () => p((e) => e + 1),
                    children: `Reverifică`,
                  }),
                ],
              })
            : o
              ? (0, z.jsxs)(z.Fragment, {
                  children: [
                    (0, z.jsxs)(`div`, {
                      className: `publication-counts`,
                      children: [
                        (0, z.jsxs)(`div`, {
                          className: `publication-ready`,
                          children: [
                            (0, z.jsx)(`b`, {
                              children: o.groups?.ready ?? o.ready,
                            }),
                            (0, z.jsx)(`span`, {
                              children: `Gata de ofertare`,
                            }),
                          ],
                        }),
                        (0, z.jsxs)(`div`, {
                          className: `publication-review`,
                          children: [
                            (0, z.jsx)(`b`, {
                              children: o.groups?.unreviewed ?? o.unreviewed,
                            }),
                            (0, z.jsx)(`span`, {
                              children: `De bifat „Verificat”`,
                            }),
                          ],
                        }),
                        (0, z.jsxs)(`div`, {
                          className: `publication-incomplete`,
                          children: [
                            (0, z.jsx)(`b`, {
                              children: o.groups?.invalid ?? o.invalid,
                            }),
                            (0, z.jsx)(`span`, {
                              children: `Cu date lipsă / erori`,
                            }),
                          ],
                        }),
                      ],
                    }),
                    (0, z.jsxs)(`p`, {
                      className: `help-text`,
                      children: [
                        o.groups?.active ?? o.active,
                        ` produse distincte · `,
                        o.active,
                        ` variante active de gramaj. `,
                        o.ready,
                        ` variante sunt gata de ofertare. Un produs este disponibil când are cel puțin o variantă pregătită.`,
                      ],
                    }),
                    (0, z.jsxs)(Mh, {
                      children: [
                        (0, z.jsx)(Nh, {
                          children: (0, z.jsxs)(W, {
                            children: [
                              (0, z.jsx)(G, { children: `Familie` }),
                              (0, z.jsx)(G, { children: `Gata` }),
                              (0, z.jsx)(G, { children: `De verificat` }),
                              (0, z.jsx)(G, { children: `Incomplete` }),
                            ],
                          }),
                        }),
                        (0, z.jsx)(Ph, {
                          children: Object.entries(
                            o.familyGroups || o.families,
                          ).map(([e, t]) =>
                            (0, z.jsxs)(
                              W,
                              {
                                children: [
                                  (0, z.jsx)(K, { children: gh[e] || e }),
                                  (0, z.jsx)(K, { children: t.ready }),
                                  (0, z.jsx)(K, { children: t.unreviewed }),
                                  (0, z.jsx)(K, { children: t.invalid }),
                                ],
                              },
                              e,
                            ),
                          ),
                        }),
                      ],
                    }),
                    o.unreviewed > 0 &&
                      (0, z.jsxs)(`div`, {
                        className: `info-note`,
                        children: [
                          o.unreviewed === 1
                            ? `Un produs are preț calculat, dar așteaptă verificarea ta.`
                            : `${o.unreviewed} variante au preț calculat, dar așteaptă verificarea ta.`,
                          ` În `,
                          (0, z.jsx)(`b`, { children: `Produse` }),
                          `, verifică direct din dreapta tabelului sau selectează mai multe produse și apasă `,
                          (0, z.jsx)(`b`, { children: `Verifică selecția` }),
                          `. Poți verifica gramajele uzuale sau toate variantele. Apoi salvează.`,
                        ],
                      }),
                    o.ready > 0
                      ? (0, z.jsxs)(`p`, {
                          className: `publication-success`,
                          children: [
                            o.ready === 1
                              ? `Poți activa ediția pentru produsul pregătit.`
                              : `Poți activa ediția pentru cele ${o.ready} variante pregătite.`,
                            ` Celelalte categorii pot fi completate într-o revizie ulterioară.`,
                          ],
                        })
                      : (0, z.jsx)(`p`, {
                          role: `alert`,
                          className: `warning-block`,
                          children: `Pentru activare este necesar cel puțin un produs activ, verificat și cu preț calculabil.`,
                        }),
                    o.issues.length > 0 &&
                      (0, z.jsxs)(`details`, {
                        className: `publication-issues`,
                        children: [
                          (0, z.jsx)(`summary`, {
                            children: `Vezi exemple de date lipsă`,
                          }),
                          o.issues.map((e) =>
                            (0, z.jsxs)(
                              `p`,
                              {
                                children: [
                                  (0, z.jsx)(`b`, { children: e.name }),
                                  (0, z.jsx)(`br`, {}),
                                  e.error,
                                ],
                              },
                              e.id,
                            ),
                          ),
                        ],
                      }),
                    (0, z.jsxs)(`details`, {
                      className: `publication-issues`,
                      children: [
                        (0, z.jsx)(`summary`, {
                          children: `Ce verifică activarea`,
                        }),
                        (0, z.jsx)(`p`, {
                          className: `help-text`,
                          children: `Control pentru activare: distribuitor · Vrancea · ridicare de la fabrică · 1.000 unități. La ofertare se verifică și condițiile alese pentru client.`,
                        }),
                      ],
                    }),
                  ],
                })
              : (0, z.jsx)(`p`, {
                  role: `status`,
                  children: `Se verifică produsele salvate…`,
                }),
          (0, z.jsx)(H, {
            variant: `outline`,
            disabled: a,
            onClick: n,
            children: `Mergi la Produse pentru verificare`,
          }),
          (0, z.jsxs)(`label`, {
            className: `check-label`,
            children: [
              (0, z.jsx)(jh, {
                checked: u,
                disabled: !o?.ready || a,
                onCheckedChange: (e) => d(e === !0),
              }),
              `Am verificat costurile, cursul, TVA-ul și politicile comerciale.`,
            ],
          }),
          (0, z.jsxs)(Eh, {
            children: [
              (0, z.jsx)(Ah, { disabled: a, children: `Înapoi` }),
              (0, z.jsx)(kh, {
                disabled: !u || !o?.ready || a,
                onClick: (e) => {
                  (e.preventDefault(), r());
                },
                children: `Activează ediția`,
              }),
            ],
          }),
        ],
      }),
    })
  );
}
function C_(e, t, n) {
  let r = n.quantity ?? 1e3,
    i = (e.quantityPolicies || []).filter(
      (e) =>
        e.active &&
        e.family === t.family &&
        e.unit === t.unit &&
        (!e.countyId || e.countyId === n.county) &&
        r >= e.minQuantity &&
        (e.maxQuantity == null || r < e.maxQuantity) &&
        e.rates[n.segment] != null,
    ),
    a = i.filter((e) => e.countyId === n.county),
    o = a.length ? a : i;
  if (o.length > 1)
    throw Error(
      `Adaosuri pe cantitate suprapuse. Verifică Politici comerciale → Cantități.`,
    );
  return o[0]?.rates[n.segment] ?? void 0;
}
function w_(e) {
  let t = e.quantityPolicies || [],
    n = [];
  new Set(t.map((e) => e.id)).size !== t.length &&
    n.push(`Poziții duplicate în adaosurile pe cantitate.`);
  for (let r of t)
    (r.maxQuantity != null &&
      r.maxQuantity <= r.minQuantity &&
      n.push(
        `Limita superioară a cantității trebuie să fie mai mare decât limita inferioară.`,
      ),
      r.unit !== `kg` &&
        (!Number.isInteger(r.minQuantity) ||
          (r.maxQuantity != null && !Number.isInteger(r.maxQuantity))) &&
        n.push(
          `Cantitățile în bucăți, role sau seturi trebuie să fie întregi.`,
        ),
      r.countyId &&
        !e.counties.some((e) => e.id === r.countyId) &&
        n.push(`Județ inexistent în adaosurile pe cantitate.`));
  for (let e = 0; e < t.length; e++)
    for (let r = e + 1; r < t.length; r++) {
      let i = t[e],
        a = t[r];
      i.active &&
        a.active &&
        i.family === a.family &&
        i.unit === a.unit &&
        i.countyId === a.countyId &&
        Math.max(i.minQuantity, a.minQuantity) <
          Math.min(i.maxQuantity ?? 1 / 0, a.maxQuantity ?? 1 / 0) &&
        Object.keys(i.rates).some(
          (e) => i.rates[e] != null && a.rates[e] != null,
        ) &&
        n.push(
          `Adaosuri suprapuse pentru aceeași familie, categorie de client și județ.`,
        );
    }
  return n;
}
var T_ = (e, t) =>
    e.manualProductionVersion !== 1 &&
    t.productionMode !== `fixed` &&
    (t.productionMode === `auto` || !!e.productionRouting?.includes(t.family)),
  E_ = (e, t, n) => e >= t && (n == null || e < n);
function D_(e, t) {
  return (
    e.family === t.family &&
    e.unit === t.unit &&
    ((e.minVolumeMl === 0 && e.maxVolumeMl == null) ||
      (t.volumeMl != null && E_(t.volumeMl, e.minVolumeMl, e.maxVolumeMl)))
  );
}
function O_(e, t, n) {
  if (
    !Number.isFinite(n) ||
    n <= 0 ||
    n > 1e9 ||
    (t.unit !== `kg` && !Number.isInteger(n))
  )
    throw Error(`Introdu o cantitate validă pentru acest produs.`);
  if (!T_(e, t)) return null;
  let r = (e.productionRules || [])
    .filter((e) => e.active && D_(e, t) && E_(n, e.minQuantity, e.maxQuantity))
    .sort((e, t) => t.priority - e.priority);
  if (!r.length)
    throw Error(
      `Nu există o regulă de fabricație pentru volumul și cantitatea cerute. Verifică intervalele din Utilaje.`,
    );
  if (r[1]?.priority === r[0].priority)
    throw Error(
      `Reguli de fabricație suprapuse cu aceeași prioritate. Corectează intervalele din Utilaje.`,
    );
  let i = r[0],
    a = e.machines?.find((e) => e.id === i.machineId);
  if (!a?.active)
    throw Error(`Utilajul regulii „` + i.name + `” este inactiv sau lipsește.`);
  if (!a.families.includes(t.family))
    throw Error(`Utilajul regulii nu este compatibil cu familia produsului.`);
  if (a.outputUnit && a.outputUnit !== t.unit && i.hourlyOutput == null)
    throw Error(`Completează productivitatea regulii în ` + t.unit + `/oră.`);
  return { rule: i, machine: a };
}
var k_ = (e, t, n, r) => Math.max(e, n) < Math.min(t ?? 1 / 0, r ?? 1 / 0);
function A_(e) {
  if (e.manualProductionVersion === 1) return [];
  let t = [],
    n = e.productionRules || [],
    r = new Set();
  for (let i of n) {
    (r.has(i.id) && t.push(`Regulă duplicată: ` + i.name),
      r.add(i.id),
      i.maxVolumeMl != null &&
        i.maxVolumeMl <= i.minVolumeMl &&
        t.push(
          i.name + `: limita superioară de volum trebuie să fie mai mare.`,
        ),
      i.maxQuantity != null &&
        i.maxQuantity <= i.minQuantity &&
        t.push(
          i.name + `: limita superioară de cantitate trebuie să fie mai mare.`,
        ),
      i.unit !== `kg` &&
        (!Number.isInteger(i.minQuantity) ||
          (i.maxQuantity != null && !Number.isInteger(i.maxQuantity))) &&
        t.push(
          i.name + `: pragurile pentru bucăți sau role trebuie să fie întregi.`,
        ));
    let n = e.machines?.find((e) => e.id === i.machineId);
    (!n || !n.families.includes(i.family)) &&
      t.push(i.name + `: alege un utilaj compatibil cu familia.`);
  }
  for (let e = 0; e < n.length; e++)
    for (let r = e + 1; r < n.length; r++) {
      let i = n[e],
        a = n[r];
      i.active &&
        a.active &&
        i.family === a.family &&
        i.unit === a.unit &&
        i.priority === a.priority &&
        k_(i.minVolumeMl, i.maxVolumeMl, a.minVolumeMl, a.maxVolumeMl) &&
        k_(i.minQuantity, i.maxQuantity, a.minQuantity, a.maxQuantity) &&
        t.push(
          `Suprapunere la aceeași prioritate: „` +
            i.name +
            `” și „` +
            a.name +
            `”.`,
        );
    }
  return t;
}
var j_ = h_().finite().min(0).max(0xe8d4a51000),
  M_ = j_.nullable(),
  N_ = m_().min(1).max(100),
  P_ = m_().max(250),
  F_ = S_([
    `representative`,
    `distributor`,
    `large`,
    `medium`,
    `small`,
    `retail`,
  ]),
  I_ = S_([`pet`, `jars`, `closures`, `dosing`, `hdpe`, `film`]),
  L_ = S_([`pet`, `purchase`, `injection`, `hdpe`, `film`]),
  R_ = v_({
    representative: M_,
    distributor: M_,
    large: M_,
    medium: M_,
    small: M_,
    retail: M_,
  }),
  z_ = v_({
    miniTrayPrice: M_.optional(),
    miniTrayGrams: M_.optional(),
    shrinkPriceKg: M_.optional(),
    shrinkGrams: M_.optional(),
    fx: j_.positive(),
    vat: j_.max(1),
    salary: j_,
    meal: j_,
    days: j_.positive(),
    hours: j_.positive(),
    electricity: j_,
    scrapPer1000: j_.max(1e3),
    productionOverhead: j_.max(10),
    indirect: j_.max(10),
    profit: j_.max(10),
    bagPriceKg: j_,
    bagGrams: j_,
    trayPrice: j_,
    trayGrams: j_,
    packagingTax: j_,
    stretchPriceKg: j_,
    stretchGrams: j_,
    palletPrice: j_,
    palletKg: j_,
    unitsPallet: j_.positive(),
    truckKm: j_,
    truckReturn: j_.positive(),
    tirKm: j_,
    tirCapacityFactor: j_.positive(),
    pallexRate: j_,
    rounding: h_().int().min(2).max(6),
  }),
  B_ = {
    octabinSize: S_([`large`, `small`]).optional(),
    octabinsPerShipment: h_().int().positive().max(104).nullable().optional(),
  },
  V_ = {
    freightMode: S_([`included`, `shipment`, `unknown`]),
    unitsPerBox: M_,
    boxesPerPallet: M_,
    palletsPerShipment: M_,
    stackLevels: h_().int().min(1).max(4),
    freight: M_,
    freightCurrency: S_([`EUR`, `RON`]),
  },
  H_ = {
    formulaInputs: __(
      v_({
        key: m_().regex(/^extra_[a-z_]{1,40}$/),
        label: m_().trim().min(1).max(100),
        value: M_,
      }),
    )
      .max(20)
      .refine(
        (e) => new Set(e.map((e) => e.key)).size === e.length,
        `Variabile duplicate`,
      )
      .optional(),
    formulaDescription: m_().max(6e3).optional(),
    materialName: P_.optional(),
  },
  U_ = S_([`bag`, `tray`, `mini`]),
  W_ = h_().finite().int().positive().max(1e9).nullable(),
  G_ = v_({ bag: W_.optional(), tray: W_.optional(), mini: W_.optional() }),
  K_ = v_({
    version: x_(1),
    referenceVersion: x_(1).optional(),
    correlationVersion: x_(1).optional(),
    standardTrayNoSleeve: x_(!0).optional(),
    rows: __(
      v_({
        family: I_,
        volumeMl: j_.positive(),
        bag: W_,
        tray: W_,
        mini: W_,
        bagGrams: M_.optional(),
        trayGrams: M_.optional(),
        miniTrayGrams: M_.optional(),
        traySleeveGrams: M_.optional(),
        shrinkGrams: M_.optional(),
        tirUnits: G_.optional(),
        pallexPacks: G_.optional(),
        pallexBagUnits: W_.optional(),
        origins: b_(
          v_({
            kind: S_([`source`, `estimate`, `manual`, `existing`]),
            note: m_().max(3e3),
          }),
        ).optional(),
        palletUnits: G_.optional(),
        truckUnits: G_.optional(),
      }),
    ).max(2e3),
  }).refine(
    (e) =>
      new Set(e.rows.map((e) => e.family + `:` + e.volumeMl)).size ===
      e.rows.length,
    `Volume duplicate în aceeași familie de ambalare.`,
  ),
  q_ = S_([`buc`, `kg`, `rolă`, `set`]),
  J_ = v_({
    petGroupId: N_.optional(),
    petUsual: g_().optional(),
    retailCapIncluded: g_().optional(),
    retailHandleIncluded: g_().optional(),
    flexCategoryId: N_.nullable().optional(),
    unitSpecs: v_({
      pieceGrams: j_.positive().nullable(),
      piecesPerRoll: j_.positive().int().nullable(),
      piecesPerSet: j_.positive().int().nullable(),
      verified: g_(),
    }).optional(),
    defaultPackaging: U_.optional(),
    ...H_,
    productionMode: S_([`auto`, `fixed`]).optional(),
    machineId: N_.nullable().optional(),
    packagingFlags: v_({
      bag: g_(),
      tray: g_(),
      stretch: g_(),
      pallet: g_(),
    }).optional(),
    trayUnits: M_.optional(),
    unitsPerPallet: M_.optional(),
    id: N_,
    name: P_.min(1),
    family: I_,
    unit: S_([`buc`, `kg`, `rolă`, `set`]),
    neck: P_,
    grams: M_,
    volumeMl: M_,
    preformId: N_.nullable(),
    capId: N_.nullable(),
    model: L_.nullable(),
    formula: m_().max(500),
    machine: P_,
    hourlyOutput: M_,
    energyKw: M_,
    operators: M_,
    packUnits: M_,
    truckUnits: M_,
    packaging: S_([`bag`, `tray`, `manual`]),
    packagingCost: M_,
    acquisition: M_,
    materialEurKg: M_,
    retailCap: M_,
    retailHandle: M_,
    includePallet: g_(),
    active: g_(),
    reviewed: g_(),
    note: m_().max(2e3),
    markupOverridesQuantity: g_().optional(),
    markup: R_.partial(),
  }),
  Y_ = v_({
    ...H_,
    model: L_,
    formula: m_().min(1).max(500),
    materialEurKg: M_,
    hourlyOutput: M_,
    operators: j_,
    energyKw: j_,
    rates: R_,
    rateSource: S_([`county`, `category`]),
    rateMode: S_([`add`, `compound`]),
    distributionFactor: j_.positive(),
  }),
  X_ = v_({
    id: N_,
    name: P_.trim().min(1),
    machineId: N_,
    family: I_,
    unit: S_([`buc`, `kg`, `rolă`, `set`]),
    minVolumeMl: j_,
    maxVolumeMl: M_,
    minQuantity: j_,
    maxQuantity: M_,
    hourlyOutput: j_.positive().nullable(),
    priority: j_.int().max(1e4),
    active: g_(),
  }),
  Z_ = v_({
    version: x_(1),
    pallexPrice: j_,
    pallexBands: __(
      v_({
        maxVolumeMl: j_.positive().nullable(),
        trays: j_.positive().int().max(1e3),
      }),
    )
      .min(1)
      .max(30),
  }).superRefine((e, t) => {
    let n = 0;
    for (let r = 0; r < e.pallexBands.length; r++) {
      let i = e.pallexBands[r].maxVolumeMl;
      (r === e.pallexBands.length - 1
        ? i !== null &&
          t.addIssue({
            code: J.custom,
            message: `Ultimul interval Palex trebuie să acopere volumele mai mari.`,
          })
        : (i == null || i <= n) &&
          t.addIssue({
            code: J.custom,
            message: `Intervalele Palex trebuie să aibă limite strict crescătoare.`,
          }),
        i != null && (n = i));
    }
  }),
  Q_ = v_({
    id: N_,
    family: I_,
    unit: q_,
    countyId: N_.nullable(),
    minQuantity: j_.max(1e9),
    maxQuantity: j_.positive().max(1e9).nullable(),
    rates: R_.partial(),
    active: g_(),
  });
v_({
  manualProductionVersion: x_(1).optional(),
  quantityPolicies: __(Q_).max(2e3).optional(),
  petCatalogVersion: x_(1).optional(),
  preformCatalogVersion: x_(1).optional(),
  commercialCatalogVersion: x_(1).optional(),
  machineCategories: __(v_({ id: N_, name: P_.trim().min(1) }))
    .max(100)
    .optional(),
  retailAccessories: v_({
    version: x_(1),
    caps: __(v_({ standard: P_.min(1), price: M_ })).max(200),
    handles: __(v_({ diameter: y_([x_(28), x_(38), x_(48)]), price: M_ })).max(
      3,
    ),
  }).optional(),
  preformLogisticsVersion: x_(1).optional(),
  transportPolicy: Z_.optional(),
  flexCategories: __(v_({ id: N_, name: P_.trim().min(1) }))
    .max(100)
    .optional(),
  packagingCatalog: K_.optional(),
  productionRules: __(X_).max(1e3).optional(),
  productionRouting: __(I_).max(6).optional(),
  machineCatalogVersion: h_().int().min(1).max(1).optional(),
  localities: __(
    v_({ id: N_, countyId: N_, name: P_.trim().min(1), distance: j_.max(1e4) }),
  )
    .max(2e3)
    .optional(),
  schemaVersion: h_().int().min(1).max(2).optional(),
  preformOffers: __(
    v_({
      id: N_,
      preformId: N_,
      supplierId: N_,
      priceMode: S_([`supplier`, `own`]).optional(),
      price: M_,
      basis: S_([`kg`, `thousand`]),
      currency: S_([`EUR`, `RON`]),
      active: g_(),
      inheritShipping: g_(),
      ...V_,
      ...B_,
    }),
  )
    .max(12e3)
    .optional(),
  machines: __(
    v_({
      categoryId: N_.nullable().optional(),
      id: N_,
      name: P_.min(1),
      families: __(I_).max(6),
      code: P_.optional(),
      section: P_.optional(),
      process: P_.optional(),
      model: P_.optional(),
      manufacturer: P_.optional(),
      serialNumber: P_.optional(),
      year: M_.optional(),
      installedKw: M_.optional(),
      cavities: M_.optional(),
      stations: M_.optional(),
      capabilities: m_().max(3e3).optional(),
      capacityNote: P_.optional(),
      capacityUnit: P_.optional(),
      location: P_.optional(),
      sourceFile: P_.optional(),
      sourceRow: j_.int().optional(),
      warnings: __(P_).max(10).optional(),
      outputUnit: S_([`buc`, `kg`, `rolă`, `set`]).nullable().optional(),
      energyKw: M_,
      operators: M_,
      hourlyOutput: M_,
      active: g_(),
      note: m_().max(2e3),
    }),
  )
    .max(1e3)
    .optional(),
  expenseOverrides: b_(
    z_
      .pick({
        salary: !0,
        meal: !0,
        days: !0,
        hours: !0,
        electricity: !0,
        productionOverhead: !0,
        indirect: !0,
        bagPriceKg: !0,
        bagGrams: !0,
        miniTrayPrice: !0,
        miniTrayGrams: !0,
        shrinkPriceKg: !0,
        shrinkGrams: !0,
        trayPrice: !0,
        trayGrams: !0,
        packagingTax: !0,
        stretchPriceKg: !0,
        stretchGrams: !0,
        palletPrice: !0,
        palletKg: !0,
        unitsPallet: !0,
      })
      .partial(),
  ).optional(),
  config: z_,
  suppliers: __(
    v_({
      standardRateBasis: b_(P_.min(1), S_([`kg`, `thousand`])).optional(),
      standardRates: b_(P_.min(1), M_)
        .refine(
          (e) =>
            Object.keys(e).length <= 200 &&
            Object.keys(e).every(
              (e) => e === e.replace(/\s+/g, ``).toUpperCase(),
            ),
          `Standarde invalide.`,
        )
        .optional(),
      id: N_,
      name: P_.min(1),
      eurKg: M_,
      country: P_,
      active: g_().optional(),
      freightMode: S_([`included`, `shipment`, `unknown`]).optional(),
      freight: M_.optional(),
      freightCurrency: S_([`EUR`, `RON`]).optional(),
      palletsPerShipment: M_.optional(),
      stackLevels: h_().int().min(1).max(2).optional(),
    }),
  ).max(200),
  preforms: __(
    v_({
      supplierSelection: S_([`auto_max`, `manual`]).optional(),
      preferredSupplierId: N_.nullable().optional(),
      variant: P_.optional(),
      toleranceGrams: j_.optional(),
      id: N_,
      neck: P_,
      grams: j_.positive(),
      color: P_,
      supplierId: N_.nullable(),
      eurKg: M_,
      sourceRow: j_.optional(),
      ...V_,
      ...B_,
    }),
  ).max(4e3),
  caps: __(
    v_({
      id: N_,
      name: P_.min(1),
      grams: j_.positive(),
      unitPrice: M_,
      currency: S_([`EUR`, `RON`]),
      ...V_,
      stackLevels: x_(1),
    }),
  ).max(1e3),
  products: __(J_).max(4e3),
  counties: __(v_({ id: N_, name: P_, distance: j_, rates: R_ }))
    .min(1)
    .max(100),
  categories: v_({
    pet: Y_,
    jars: Y_,
    closures: Y_,
    dosing: Y_,
    hdpe: Y_,
    film: Y_,
  }),
  policyOverrides: b_(R_.partial()),
  source: m_().max(3e3),
}).superRefine((e, t) => {
  let n = new Map();
  for (let r of e.products)
    if (r.petGroupId) {
      (r.family !== `pet` ||
        (r.preformId != null &&
          !e.preforms.some(
            (e) =>
              e.id === r.preformId && e.grams === r.grams && e.neck === r.neck,
          ))) &&
        t.addIssue({
          code: J.custom,
          message: `Preformă sau gramaj incompatibil la ` + r.name,
        });
      let i = n.get(r.petGroupId) || [];
      (i.push(r), n.set(r.petGroupId, i));
    }
  for (let e of n.values()) {
    let n = e[0];
    (e.some(
      (e) =>
        e.name !== n.name || e.volumeMl !== n.volumeMl || e.neck !== n.neck,
    ) ||
      new Set(e.map((e) => e.preformId)).size !== e.length) &&
      t.addIssue({
        code: J.custom,
        message:
          `Gramaje duplicate sau specificații necorelate în produsul ` + n.name,
      });
  }
  if (e.preformCatalogVersion === 1) {
    let n = e.preforms.map(
      (e) => e.neck.replace(/\s+/g, ``).toUpperCase() + `:` + e.grams,
    );
    new Set(n).size !== n.length &&
      t.addIssue({
        code: J.custom,
        message: `Există deja o preformă cu același standard și gramaj. Folosește rândul existent pentru a adăuga furnizori.`,
      });
  }
  if (e.machineCategories) {
    let n = e.machineCategories.map((e) => e.id),
      r = e.machineCategories.map((e) => e.name.trim().toLocaleLowerCase(`ro`));
    (new Set(n).size !== n.length || new Set(r).size !== r.length) &&
      t.addIssue({
        code: J.custom,
        message: `Categorii de utilaje duplicate.`,
      });
    for (let r of e.machines || [])
      r.categoryId &&
        !n.includes(r.categoryId) &&
        t.addIssue({
          code: J.custom,
          message: `Categorie inexistentă la ` + r.name,
        });
  }
  e.flexCategories &&
    new Set(e.flexCategories.map((e) => e.id)).size !==
      e.flexCategories.length &&
    t.addIssue({ code: J.custom, message: `Categorii flexibile duplicate.` });
  for (let n of [...A_(e), ...w_(e)])
    t.addIssue({ code: J.custom, message: n });
  new Set((e.localities || []).map((e) => e.id)).size !==
    (e.localities || []).length &&
    t.addIssue({ code: J.custom, message: `Localități duplicate.` });
  for (let n of e.localities || [])
    e.counties.some((e) => e.id === n.countyId) ||
      t.addIssue({ code: J.custom, message: `Județ inexistent la ` + n.name });
  for (let n of [`products`, `preforms`, `suppliers`, `counties`, `caps`]) {
    let r = e[n].map((e) => e.id);
    new Set(r).size !== r.length &&
      t.addIssue({ code: J.custom, message: `Identificatori repetați: ${n}` });
  }
  for (let n of e.products)
    e.retailAccessories &&
      [`pet`, `jars`].includes(n.family) &&
      n.unit !== `buc` &&
      t.addIssue({
        code: J.custom,
        message: `PET-urile și borcanele PET se vând doar la bucată.`,
      });
  for (let n of e.preforms)
    n.preferredSupplierId &&
      !e.suppliers.some((e) => e.id === n.preferredSupplierId) &&
      t.addIssue({ code: J.custom, message: `Furnizor preferat inexistent.` });
  for (let n of e.preforms)
    n.supplierId &&
      !e.suppliers.some((e) => e.id === n.supplierId) &&
      t.addIssue({ code: J.custom, message: `Furnizor inexistent.` });
  if (e.schemaVersion === 2) {
    (!e.preformOffers || !e.machines) &&
      t.addIssue({
        code: J.custom,
        message: `Lipsesc ofertele furnizorilor sau utilajele.`,
      });
    let n = new Set();
    for (let r of e.preformOffers || []) {
      let i = r.preformId + `:` + r.supplierId;
      (n.has(i) &&
        t.addIssue({
          code: J.custom,
          message: `Ofertă furnizor repetată pentru aceeași preformă.`,
        }),
        n.add(i),
        (!e.preforms.some((e) => e.id === r.preformId) ||
          !e.suppliers.some((e) => e.id === r.supplierId)) &&
          t.addIssue({
            code: J.custom,
            message: `Ofertă de preformă cu legături inexistente.`,
          }));
    }
    new Set((e.machines || []).map((e) => e.id)).size !== e.machines?.length &&
      t.addIssue({ code: J.custom, message: `Utilaje duplicate.` });
    for (let n of e.products)
      n.machineId &&
        !e.machines?.some(
          (e) => e.id === n.machineId && e.families.includes(n.family),
        ) &&
        t.addIssue({
          code: J.custom,
          message: `Utilaj incompatibil la ` + n.name,
        });
  }
});
var $_ = v_({
    packaging: U_.optional(),
    quantity: j_.positive().max(1e9).optional(),
    locality: m_().max(100).default(``),
    county: N_,
    segment: F_,
    delivery: S_([`exw`, `truck`, `tir`, `pallex`]),
  }),
  ev = v_({
    name: m_().max(1e3),
    price: M_,
    currency: S_([`EUR`, `RON`]).nullable(),
    unit: q_.nullable(),
    vatMode: S_([`net`, `gross`]).nullable(),
    vatRate: j_.max(1).nullable(),
    unitsPerOfferUnit: j_.positive().nullable(),
    offerUnit: q_,
  });
($_.extend({
  offerKind: S_([`custom`, `general`, `mixed`]).default(`custom`),
  historicalEdition: g_().default(!1),
  editionId: N_,
  title: P_.min(1),
  customer: P_,
  customerContact: P_.default(``),
  deliveryCity: P_.default(``),
  deliveryAddress: m_().trim().max(500).default(``),
  paymentTerms: m_().trim().max(500).default(``),
  deliveryTime: m_().trim().max(500).default(``),
  orderConditions: m_().trim().max(1e3).default(``),
  validUntil: m_()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((e) => {
      let t = new Date(e);
      return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === e;
    }, `Dată invalidă`),
  notes: m_().max(3e3),
  parentId: N_.nullable().optional(),
  requestKey: m_().uuid(),
  items: __(
    v_({
      id: N_,
      source: ev.optional(),
      unit: q_.optional(),
      packaging: U_.optional(),
      quantity: j_.positive().max(1e9),
    }),
  )
    .min(1)
    .max(500),
}),
  v_({
    username: m_()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9._@-]{3,80}$/),
    password: m_().min(12).max(256),
    name: P_.min(2),
  }));
function tv(e, t = 2) {
  if (!Number.isFinite(e) || !Number.isInteger(t) || t < 0 || t > 6)
    throw Error(`Valoare monetară invalidă.`);
  let n = 10 ** t;
  return Math.round((e + 2 ** -52) * n) / n;
}
var nv = [
  { maxVolumeMl: 500, trays: 20 },
  { maxVolumeMl: 1e3, trays: 17 },
  { maxVolumeMl: 2e3, trays: 12 },
  { maxVolumeMl: 5e3, trays: 7 },
  { maxVolumeMl: null, trays: 5 },
];
function rv(e) {
  return e == null
    ? `—`
    : new Intl.NumberFormat(`ro-RO`, { maximumFractionDigits: 3 }).format(
        e >= 1e3 ? e / 1e3 : e,
      ) + (e >= 1e3 ? `L` : `ml`);
}
function iv(e) {
  if (e.transportPolicy) return e;
  let t = structuredClone(e);
  ((t.transportPolicy = {
    version: 1,
    pallexPrice: 550,
    pallexBands: structuredClone(nv),
  }),
    (t.config.tirCapacityFactor = 2.2));
  for (let e of t.products) e.reviewed = !1;
  return t;
}
var av = (e, t) =>
    e.packagingCatalog?.rows.find(
      (e) => e.family === t.family && e.volumeMl === t.volumeMl,
    ),
  ov = (e, t) =>
    t ?? e.defaultPackaging ?? (e.packaging === `tray` ? `tray` : `bag`);
function sv(e, t, n) {
  return av(e, t)?.truckUnits?.[n] ?? t.truckUnits;
}
function cv(e, t, n, r = e.config) {
  let i = av(e, t)?.tirUnits?.[n];
  if (i != null) return i;
  let a = sv(e, t, n);
  return a == null ? null : Math.floor(a * r.tirCapacityFactor);
}
function lv(e, t, n) {
  if (t.pallexPacks?.[n] != null) return t.pallexPacks[n];
  let r =
    t.pallexPacks?.tray ??
    e.transportPolicy?.pallexBands.find(
      (e) => e.maxVolumeMl == null || t.volumeMl <= e.maxVolumeMl,
    )?.trays;
  return r == null ? null : r * (n === `mini` ? 3 : 1);
}
function uv(e, t, n) {
  let r = av(e, t);
  if (r && n !== `bag`) {
    let t = lv(e, r, n),
      i = r[n];
    return t != null && i != null ? t * i : null;
  }
  return (
    r?.pallexBagUnits ??
    r?.palletUnits?.[n] ??
    t.unitsPerPallet ??
    { ...e.config, ...e.expenseOverrides?.[t.family] }.unitsPallet
  );
}
var dv = (e, t) => {
  if (e == null || !Number.isFinite(e) || e <= 0)
    throw Error(`Completează ` + t + ` în Cheltuieli → Transport.`);
  return e;
};
function fv(e, t, n, r, i, a, o) {
  if (r === `pallex`) {
    let n = dv(uv(e, t, a), `capacitatea pe palet`),
      r = o == null ? n : dv(o, `cantitatea livrată`);
    return (e.transportPolicy.pallexPrice * Math.ceil(r / n)) / r;
  }
  return r === `tir`
    ? (i * n.tirKm) / dv(cv(e, t, a, n), `capacitatea TIR-ului`)
    : (i * n.truckKm * n.truckReturn) /
        dv(sv(e, t, a), `capacitatea camionului`);
}
var pv = {
    material: 1,
    material_net: 0.95,
    rebuturi: 0.03,
    transport_intrare: 0.02,
    productie: 0.3,
    salarii: 0.1,
    bonuri: 0.02,
    energie: 0.13,
    indirecte_productie: 0.05,
    ambalare: 0.1,
    capac: 0.2,
    indirecte: 0.1,
    profit: 0.1,
    rebut: 1.03,
    achizitie: 1,
    gramaj: 30,
    curs: 5,
  },
  mv = (e, t, n = 1) => {
    let r = { ...e };
    for (let [e, i] of Object.entries(t)) r[e] = (r[e] || 0) + i * n;
    return r;
  },
  hv = (e, t) =>
    Object.fromEntries(Object.entries(e).map(([e, n]) => [e, n * t]));
function gv(e, t, n) {
  let r = e.trim();
  if (!r || r.length > 500)
    throw Error(`Formula trebuie să aibă între 1 și 500 de caractere.`);
  let i = r.match(/[a-z_]+|\d+(?:\.\d+)?|[()+*/-]/g) || [];
  if (i.join(``) !== r.replace(/\s/g, ``))
    throw Error(`Formula acceptă variabile, numere, paranteze și + − × /.`);
  let a = 0,
    o = () => {
      let e = i[a++];
      if (e === `(`) {
        let e = c();
        if (i[a++] !== `)`) throw Error(`Paranteze incomplete.`);
        return e;
      }
      if (e === `-`) {
        let e = o();
        return { value: -e.value, parts: hv(e.parts, -1) };
      }
      if (e === `+`) return o();
      if (e && /^\d/.test(e)) return { value: Number(e), parts: {} };
      if (e && Object.hasOwn(t, e)) return { value: t[e], parts: n?.[e] || {} };
      throw Error(`Variabilă necunoscută: ${e || `sfârșit de formulă`}.`);
    },
    s = () => {
      let e = o();
      for (; i[a] === `*` || i[a] === `/`;) {
        let t = i[a++],
          r = o();
        if (t === `/` && r.value === 0) throw Error(`Împărțire la zero.`);
        if (
          n &&
          ((Object.keys(e.parts).length && Object.keys(r.parts).length) ||
            (t === `/` && Object.keys(r.parts).length))
        )
          throw Error(
            `Formula neliniară nu permite defalcarea exactă a costurilor.`,
          );
        e =
          t === `*`
            ? {
                value: e.value * r.value,
                parts: mv(hv(e.parts, r.value), hv(r.parts, e.value)),
              }
            : { value: e.value / r.value, parts: hv(e.parts, 1 / r.value) };
      }
      return e;
    },
    c = () => {
      let e = s();
      for (; i[a] === `+` || i[a] === `-`;) {
        let t = i[a++],
          n = s(),
          r = t === `+` ? 1 : -1;
        e = { value: e.value + r * n.value, parts: mv(e.parts, n.parts, r) };
      }
      return e;
    },
    l = c();
  if (a !== i.length || !Number.isFinite(l.value) || l.value < 0)
    throw Error(`Formula nu produce un cost valid.`);
  return l;
}
function _v(e, t) {
  return gv(e, t).value;
}
function vv(e, t, n) {
  return gv(e, t, n);
}
function yv(e, t) {
  return [
    ...new Map(
      [...(e.formulaInputs || []), ...(t.formulaInputs || [])].map((e) => [
        e.key,
        e,
      ]),
    ).values(),
  ];
}
function bv(e, t = [], n = !1) {
  if (new Set(t.map((e) => e.key)).size !== t.length)
    throw Error(`Variabile suplimentare duplicate.`);
  if (n && !/\bcapac\b/.test(e))
    throw Error(`Formula borcanelor trebuie să includă capacul.`);
  let r = { ...pv, ...Object.fromEntries(t.map((e) => [e.key, e.value ?? 1])) };
  if ((_v(e, r), n && _v(e, { ...r, capac: 2 }) <= _v(e, { ...r, capac: 1 })))
    throw Error(`Capacul trebuie să contribuie pozitiv la prețul borcanului.`);
  for (let t of [0.1, 2, 10])
    _v(
      e,
      Object.fromEntries(
        Object.entries(r).map(([e, n]) => [
          e,
          [`profit`, `indirecte`, `rebut`, `curs`, `gramaj`].includes(e)
            ? n
            : n * t,
        ]),
      ),
    );
}
var xv = (e) => (e === `small` ? 2 : 1),
  Sv = (e) => 2 * xv(e),
  Cv = (e) => 26 * Sv(e),
  wv = (e) => (/\b105\s*(?:mm)?\b/i.test(e) ? `small` : `large`),
  Tv = (e) => e.octabinSize ?? wv(e.neck);
function Ev(e) {
  if (e.preformLogisticsVersion === 1) return e;
  let t = structuredClone(e);
  t.preformLogisticsVersion = 1;
  for (let e of t.suppliers) e.freightMode = km(e);
  for (let e of t.preformOffers || [])
    !e.inheritShipping &&
      e.freightMode === `unknown` &&
      km(t.suppliers.find((t) => t.id === e.supplierId)) !== `unknown` &&
      (e.inheritShipping = !0);
  for (let e of t.preforms)
    ((e.octabinSize = Tv(e)), (e.stackLevels = Sv(e.octabinSize)));
  for (let e of t.preformOffers || [])
    !e.inheritShipping &&
      e.octabinsPerShipment == null &&
      (e.octabinsPerShipment = e.palletsPerShipment);
  for (let e of t.products)
    (e.family === `pet` || e.family === `jars`) && (e.reviewed = !1);
  return t;
}
var Dv = {
    version: 1,
    file: `CAT-Rigide.xlsx`,
    sha256: `e5f75760755b7e02e902652f3bb9dc70fdd3f0bcd3171d962df1e8cf0879f79a`,
    warnings: [
      `BORCANE!A10 indică 20 L; B10 indică 15 L. Volumul este preluat din denumirea completă A10.`,
      `Notele de sub tabel indică 0,210 / 0,700 g; coloana E și ordinea de mărime stabilesc 210 / 700 g.`,
    ],
    records: [
      {
        family: `pet`,
        volumeMl: 50,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D2:G2`,
      },
      {
        family: `pet`,
        volumeMl: 50,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D3:G3`,
      },
      {
        family: `pet`,
        volumeMl: 50,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D4:G4`,
      },
      {
        family: `pet`,
        volumeMl: 50,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D5:G5`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D6:G6`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D7:G7`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D8:G8`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `mini`,
        grams: 210,
        units: 175,
        packsPerPallet: 48,
        source: `PET!D9:G9`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `mini`,
        grams: 210,
        units: 217,
        packsPerPallet: 48,
        source: `PET!D10:G10`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D11:G11`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `mini`,
        grams: 210,
        units: 175,
        packsPerPallet: 48,
        source: `PET!D12:G12`,
      },
      {
        family: `pet`,
        volumeMl: 100,
        mode: `bag`,
        grams: 115,
        units: 500,
        packsPerPallet: null,
        source: `PET!D13:G13`,
      },
      {
        family: `pet`,
        volumeMl: 125,
        mode: `bag`,
        grams: 115,
        units: 300,
        packsPerPallet: null,
        source: `PET!D14:G14`,
      },
      {
        family: `pet`,
        volumeMl: 125,
        mode: `bag`,
        grams: 115,
        units: 300,
        packsPerPallet: null,
        source: `PET!D15:G15`,
      },
      {
        family: `pet`,
        volumeMl: 200,
        mode: `bag`,
        grams: 115,
        units: 250,
        packsPerPallet: null,
        source: `PET!D16:G16`,
      },
      {
        family: `pet`,
        volumeMl: 200,
        mode: `mini`,
        grams: 210,
        units: 128,
        packsPerPallet: 39,
        source: `PET!D17:G17`,
      },
      {
        family: `pet`,
        volumeMl: 200,
        mode: `bag`,
        grams: 115,
        units: 250,
        packsPerPallet: null,
        source: `PET!D18:G18`,
      },
      {
        family: `pet`,
        volumeMl: 200,
        mode: `mini`,
        grams: 210,
        units: 128,
        packsPerPallet: 39,
        source: `PET!D19:G19`,
      },
      {
        family: `pet`,
        volumeMl: 200,
        mode: `bag`,
        grams: 115,
        units: 250,
        packsPerPallet: null,
        source: `PET!D20:G20`,
      },
      {
        family: `pet`,
        volumeMl: 200,
        mode: `bag`,
        grams: 115,
        units: 250,
        packsPerPallet: null,
        source: `PET!D21:G21`,
      },
      {
        family: `pet`,
        volumeMl: 250,
        mode: `tray`,
        grams: 700,
        units: 350,
        packsPerPallet: 15,
        source: `PET!D22:G22`,
      },
      {
        family: `pet`,
        volumeMl: 250,
        mode: `bag`,
        grams: 115,
        units: 250,
        packsPerPallet: null,
        source: `PET!D23:G23`,
      },
      {
        family: `pet`,
        volumeMl: 250,
        mode: `bag`,
        grams: 115,
        units: 250,
        packsPerPallet: null,
        source: `PET!D24:G24`,
      },
      {
        family: `pet`,
        volumeMl: 250,
        mode: `bag`,
        grams: 115,
        units: 204,
        packsPerPallet: null,
        source: `PET!D25:G25`,
      },
      {
        family: `pet`,
        volumeMl: 250,
        mode: `mini`,
        grams: 210,
        units: 120,
        packsPerPallet: 36,
        source: `PET!D26:G26`,
      },
      {
        family: `pet`,
        volumeMl: 250,
        mode: `bag`,
        grams: 115,
        units: 210,
        packsPerPallet: null,
        source: `PET!D27:G27`,
      },
      {
        family: `pet`,
        volumeMl: 250,
        mode: `mini`,
        grams: 210,
        units: 90,
        packsPerPallet: 36,
        source: `PET!D28:G28`,
      },
      {
        family: `pet`,
        volumeMl: 300,
        mode: `tray`,
        grams: 700,
        units: 299,
        packsPerPallet: 12,
        source: `PET!D29:G29`,
      },
      {
        family: `pet`,
        volumeMl: 300,
        mode: `tray`,
        grams: 700,
        units: 299,
        packsPerPallet: 12,
        source: `PET!D30:G30`,
      },
      {
        family: `pet`,
        volumeMl: 300,
        mode: `tray`,
        grams: 700,
        units: 299,
        packsPerPallet: 12,
        source: `PET!D31:G31`,
      },
      {
        family: `pet`,
        volumeMl: 300,
        mode: `tray`,
        grams: 700,
        units: 299,
        packsPerPallet: 12,
        source: `PET!D32:G32`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `bag`,
        grams: 115,
        units: 176,
        packsPerPallet: null,
        source: `PET!D33:G33`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `mini`,
        grams: 210,
        units: 299,
        packsPerPallet: 13,
        source: `PET!D34:G34`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `bag`,
        grams: 115,
        units: 160,
        packsPerPallet: null,
        source: `PET!D35:G35`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `bag`,
        grams: 115,
        units: 210,
        packsPerPallet: null,
        source: `PET!D36:G36`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `mini`,
        grams: 210,
        units: 95,
        packsPerPallet: 36,
        source: `PET!D37:G37`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D38:G38`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `bag`,
        grams: 115,
        units: 210,
        packsPerPallet: null,
        source: `PET!D39:G39`,
      },
      {
        family: `pet`,
        volumeMl: 330,
        mode: `mini`,
        grams: 210,
        units: 75,
        packsPerPallet: 36,
        source: `PET!D40:G40`,
      },
      {
        family: `pet`,
        volumeMl: 350,
        mode: `bag`,
        grams: 115,
        units: 176,
        packsPerPallet: null,
        source: `PET!D41:G41`,
      },
      {
        family: `pet`,
        volumeMl: 380,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D42:G42`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `bag`,
        grams: 115,
        units: 182,
        packsPerPallet: null,
        source: `PET!D43:G43`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `bag`,
        grams: 115,
        units: null,
        packsPerPallet: null,
        source: `PET!D44:G44`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `tray`,
        grams: 700,
        units: 264,
        packsPerPallet: 10,
        source: `PET!D45:G45`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `mini`,
        grams: 210,
        units: 264,
        packsPerPallet: 10,
        source: `PET!D46:G46`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `mini`,
        grams: 210,
        units: 90,
        packsPerPallet: 33,
        source: `PET!D47:G47`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `mini`,
        grams: 210,
        units: 66,
        packsPerPallet: 33,
        source: `PET!D48:G48`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `mini`,
        grams: 210,
        units: 90,
        packsPerPallet: 33,
        source: `PET!D49:G49`,
      },
      {
        family: `pet`,
        volumeMl: 400,
        mode: `mini`,
        grams: 210,
        units: 66,
        packsPerPallet: 33,
        source: `PET!D50:G50`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 143,
        packsPerPallet: null,
        source: `PET!D51:G51`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 242,
        packsPerPallet: 11,
        source: `PET!D52:G52`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 200,
        packsPerPallet: 13,
        source: `PET!D53:G53`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 200,
        packsPerPallet: 13,
        source: `PET!D54:G54`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 177,
        packsPerPallet: 9,
        source: `PET!D55:G55`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 200,
        packsPerPallet: 13,
        source: `PET!D56:G56`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D57:G57`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 200,
        packsPerPallet: null,
        source: `PET!D58:G58`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 200,
        packsPerPallet: null,
        source: `PET!D59:G59`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 200,
        packsPerPallet: null,
        source: `PET!D60:G60`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 200,
        packsPerPallet: 13,
        source: `PET!D61:G61`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 200,
        packsPerPallet: null,
        source: `PET!D62:G62`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 220,
        packsPerPallet: null,
        source: `PET!D63:G63`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 220,
        packsPerPallet: null,
        source: `PET!D64:G64`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 198,
        packsPerPallet: null,
        source: `PET!D65:G65`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 198,
        packsPerPallet: null,
        source: `PET!D66:G66`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 220,
        packsPerPallet: null,
        source: `PET!D67:G67`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 220,
        packsPerPallet: null,
        source: `PET!D68:G68`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 198,
        packsPerPallet: null,
        source: `PET!D69:G69`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 198,
        packsPerPallet: null,
        source: `PET!D70:G70`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 177,
        packsPerPallet: 9,
        source: `PET!D71:G71`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: 200,
        packsPerPallet: 13,
        source: `PET!D72:G72`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 216,
        packsPerPallet: null,
        source: `PET!D73:G73`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 200,
        packsPerPallet: null,
        source: `PET!D74:G74`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `tray`,
        grams: 700,
        units: null,
        packsPerPallet: null,
        source: `PET!D75:G75`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 198,
        packsPerPallet: null,
        source: `PET!D76:G76`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D77:G77`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 143,
        packsPerPallet: null,
        source: `PET!D78:G78`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D79:G79`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `mini`,
        grams: 210,
        units: 70,
        packsPerPallet: 33,
        source: `PET!D80:G80`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D81:G81`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 143,
        packsPerPallet: null,
        source: `PET!D82:G82`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `mini`,
        grams: 210,
        units: 55,
        packsPerPallet: 33,
        source: `PET!D83:G83`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D84:G84`,
      },
      {
        family: `pet`,
        volumeMl: 500,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D85:G85`,
      },
      {
        family: `pet`,
        volumeMl: 600,
        mode: `bag`,
        grams: 115,
        units: 150,
        packsPerPallet: null,
        source: `PET!D86:G86`,
      },
      {
        family: `pet`,
        volumeMl: 700,
        mode: `bag`,
        grams: 115,
        units: 153,
        packsPerPallet: null,
        source: `PET!D87:G87`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `tray`,
        grams: 700,
        units: 162,
        packsPerPallet: 11,
        source: `PET!D88:G88`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `mini`,
        grams: 210,
        units: 50,
        packsPerPallet: 21,
        source: `PET!D89:G89`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `mini`,
        grams: 210,
        units: 50,
        packsPerPallet: 21,
        source: `PET!D90:G90`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `mini`,
        grams: 210,
        units: 50,
        packsPerPallet: 21,
        source: `PET!D91:G91`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `mini`,
        grams: 210,
        units: 50,
        packsPerPallet: 21,
        source: `PET!D92:G92`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D93:G93`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `bag`,
        grams: 115,
        units: 153,
        packsPerPallet: null,
        source: `PET!D94:G94`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `tray`,
        grams: 700,
        units: 200,
        packsPerPallet: 10,
        source: `PET!D95:G95`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `bag`,
        grams: 115,
        units: 153,
        packsPerPallet: null,
        source: `PET!D96:G96`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `tray`,
        grams: 700,
        units: 162,
        packsPerPallet: 8,
        source: `PET!D97:G97`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D98:G98`,
      },
      {
        family: `pet`,
        volumeMl: 750,
        mode: `bag`,
        grams: 115,
        units: 168,
        packsPerPallet: null,
        source: `PET!D99:G99`,
      },
      {
        family: `pet`,
        volumeMl: 900,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D100:G100`,
      },
      {
        family: `pet`,
        volumeMl: 900,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D101:G101`,
      },
      {
        family: `pet`,
        volumeMl: 900,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D102:G102`,
      },
      {
        family: `pet`,
        volumeMl: 900,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D103:G103`,
      },
      {
        family: `pet`,
        volumeMl: 900,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D104:G104`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D105:G105`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D106:G106`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `tray`,
        grams: 700,
        units: 162,
        packsPerPallet: 9,
        source: `PET!D107:G107`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D108:G108`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D111:G111`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `mini`,
        grams: 210,
        units: 50,
        packsPerPallet: 21,
        source: `PET!D112:G112`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `mini`,
        grams: 210,
        units: 50,
        packsPerPallet: 21,
        source: `PET!D113:G113`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 110,
        packsPerPallet: null,
        source: `PET!D117:G117`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `tray`,
        grams: 700,
        units: 136,
        packsPerPallet: 10,
        source: `PET!D119:G119`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `tray`,
        grams: 700,
        units: 96,
        packsPerPallet: 10,
        source: `PET!D120:G120`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D121:G121`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D122:G122`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D123:G123`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D124:G124`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D125:G125`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D126:G126`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D127:G127`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `tray`,
        grams: 700,
        units: 136,
        packsPerPallet: 10,
        source: `PET!D128:G128`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D129:G129`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D130:G130`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `tray`,
        grams: 700,
        units: 136,
        packsPerPallet: 10,
        source: `PET!D131:G131`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `tray`,
        grams: 700,
        units: 136,
        packsPerPallet: 10,
        source: `PET!D132:G132`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `mini`,
        grams: 210,
        units: 50,
        packsPerPallet: 21,
        source: `PET!D133:G133`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 110,
        packsPerPallet: null,
        source: `PET!D134:G134`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D135:G135`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D136:G136`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D137:G137`,
      },
      {
        family: `pet`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 115,
        units: 100,
        packsPerPallet: null,
        source: `PET!D138:G138`,
      },
      {
        family: `pet`,
        volumeMl: 1400,
        mode: `tray`,
        grams: 700,
        units: 120,
        packsPerPallet: 6,
        source: `PET!D139:G139`,
      },
      {
        family: `pet`,
        volumeMl: 1400,
        mode: `tray`,
        grams: 700,
        units: 120,
        packsPerPallet: 6,
        source: `PET!D140:G140`,
      },
      {
        family: `pet`,
        volumeMl: 1500,
        mode: `bag`,
        grams: 115,
        units: 102,
        packsPerPallet: null,
        source: `PET!D141:G141`,
      },
      {
        family: `pet`,
        volumeMl: 1500,
        mode: `bag`,
        grams: 115,
        units: 102,
        packsPerPallet: null,
        source: `PET!D142:G142`,
      },
      {
        family: `pet`,
        volumeMl: 1500,
        mode: `bag`,
        grams: 115,
        units: 102,
        packsPerPallet: null,
        source: `PET!D143:G143`,
      },
      {
        family: `pet`,
        volumeMl: 1500,
        mode: `tray`,
        grams: 700,
        units: 120,
        packsPerPallet: 8,
        source: `PET!D144:G144`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D145:G145`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D146:G146`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 75,
        packsPerPallet: null,
        source: `PET!D147:G147`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 80,
        packsPerPallet: null,
        source: `PET!D148:G148`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 75,
        packsPerPallet: null,
        source: `PET!D149:G149`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 75,
        packsPerPallet: null,
        source: `PET!D150:G150`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 75,
        packsPerPallet: null,
        source: `PET!D151:G151`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 75,
        packsPerPallet: null,
        source: `PET!D152:G152`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D153:G153`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 75,
        packsPerPallet: null,
        source: `PET!D154:G154`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D155:G155`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 50,
        packsPerPallet: null,
        source: `PET!D156:G156`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 59,
        packsPerPallet: null,
        source: `PET!D157:G157`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D158:G158`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 60,
        packsPerPallet: null,
        source: `PET!D159:G159`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D160:G160`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D161:G161`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: 70,
        packsPerPallet: null,
        source: `PET!D162:G162`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: null,
        packsPerPallet: null,
        source: `PET!D163:G163`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `tray`,
        grams: 700,
        units: 96,
        packsPerPallet: 8,
        source: `PET!D164:G164`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: null,
        packsPerPallet: null,
        source: `PET!D165:G165`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: null,
        packsPerPallet: null,
        source: `PET!D166:G166`,
      },
      {
        family: `pet`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 125,
        units: null,
        packsPerPallet: null,
        source: `PET!D167:G167`,
      },
      {
        family: `pet`,
        volumeMl: 3e3,
        mode: `bag`,
        grams: 130,
        units: 72,
        packsPerPallet: null,
        source: `PET!D168:G168`,
      },
      {
        family: `pet`,
        volumeMl: 3e3,
        mode: `bag`,
        grams: 130,
        units: 54,
        packsPerPallet: null,
        source: `PET!D169:G169`,
      },
      {
        family: `pet`,
        volumeMl: 3e3,
        mode: `bag`,
        grams: 130,
        units: 60,
        packsPerPallet: null,
        source: `PET!D170:G170`,
      },
      {
        family: `pet`,
        volumeMl: 4e3,
        mode: `tray`,
        grams: 700,
        units: 54,
        packsPerPallet: 7,
        source: `PET!D171:G171`,
      },
      {
        family: `pet`,
        volumeMl: 4e3,
        mode: `tray`,
        grams: 700,
        units: 40,
        packsPerPallet: 8,
        source: `PET!D172:G172`,
      },
      {
        family: `pet`,
        volumeMl: 4e3,
        mode: `tray`,
        grams: 700,
        units: 40,
        packsPerPallet: 8,
        source: `PET!D173:G173`,
      },
      {
        family: `pet`,
        volumeMl: 5e3,
        mode: `bag`,
        grams: 130,
        units: 30,
        packsPerPallet: null,
        source: `PET!D174:G174`,
      },
      {
        family: `pet`,
        volumeMl: 5e3,
        mode: `bag`,
        grams: 130,
        units: 30,
        packsPerPallet: null,
        source: `PET!D175:G175`,
      },
      {
        family: `pet`,
        volumeMl: 5e3,
        mode: `bag`,
        grams: 130,
        units: 30,
        packsPerPallet: null,
        source: `PET!D176:G176`,
      },
      {
        family: `pet`,
        volumeMl: 5e3,
        mode: `bag`,
        grams: 130,
        units: 30,
        packsPerPallet: null,
        source: `PET!D177:G177`,
      },
      {
        family: `pet`,
        volumeMl: 1e4,
        mode: `bag`,
        grams: 130,
        units: 20,
        packsPerPallet: null,
        source: `PET!D178:G178`,
      },
      {
        family: `pet`,
        volumeMl: 1e4,
        mode: `bag`,
        grams: 130,
        units: 20,
        packsPerPallet: null,
        source: `PET!D179:G179`,
      },
      {
        family: `pet`,
        volumeMl: 1e4,
        mode: `bag`,
        grams: 130,
        units: 20,
        packsPerPallet: null,
        source: `PET!D180:G180`,
      },
      {
        family: `jars`,
        volumeMl: 1e3,
        mode: `bag`,
        grams: 100,
        units: 12,
        packsPerPallet: 60,
        source: `BORCANE!D2:G2`,
      },
      {
        family: `jars`,
        volumeMl: 1500,
        mode: `bag`,
        grams: 100,
        units: 12,
        packsPerPallet: 54,
        source: `BORCANE!D3:G3`,
      },
      {
        family: `jars`,
        volumeMl: 2e3,
        mode: `bag`,
        grams: 100,
        units: 12,
        packsPerPallet: 54,
        source: `BORCANE!D4:G4`,
      },
      {
        family: `jars`,
        volumeMl: 3e3,
        mode: `bag`,
        grams: 100,
        units: 9,
        packsPerPallet: 48,
        source: `BORCANE!D5:G5`,
      },
      {
        family: `jars`,
        volumeMl: 5e3,
        mode: `bag`,
        grams: 100,
        units: 6,
        packsPerPallet: 42,
        source: `BORCANE!D6:G6`,
      },
      {
        family: `jars`,
        volumeMl: 8e3,
        mode: `bag`,
        grams: 100,
        units: 6,
        packsPerPallet: 30,
        source: `BORCANE!D7:G7`,
      },
      {
        family: `jars`,
        volumeMl: 1e4,
        mode: `bag`,
        grams: 100,
        units: 6,
        packsPerPallet: 28,
        source: `BORCANE!D8:G8`,
      },
      {
        family: `jars`,
        volumeMl: 15e3,
        mode: `bag`,
        grams: 100,
        units: 6,
        packsPerPallet: 15,
        source: `BORCANE!D9:G9`,
      },
      {
        family: `jars`,
        volumeMl: 2e4,
        mode: `bag`,
        grams: 100,
        units: 6,
        packsPerPallet: 12,
        source: `BORCANE!D10:G10`,
      },
    ],
  },
  Ov = Dv.records,
  kv = [`bag`, `tray`, `mini`],
  Av = (e) => e != null && Number.isFinite(e) && e > 0,
  jv = (e) => Math.max(1, Math.floor(e + 1e-9)),
  Mv = (e) => Math.round(e * 100) / 100,
  Nv = { tray: 800 * 1200, mini: 400 * 800 },
  Pv = (e, t) => ({ kind: e, note: t }),
  Fv = (e) => `${Dv.file} · ${e.source}`,
  Iv = (e, t) =>
    [...e].sort(
      (e, n) =>
        Math.abs(e.volumeMl - t) - Math.abs(n.volumeMl - t) ||
        e.volumeMl - n.volumeMl ||
        (e.units ?? 1 / 0) - (n.units ?? 1 / 0),
    )[0];
function Lv(e, t, n) {
  let r = Ov.filter(
    (r) => r.family === e && r.volumeMl === t && r.mode === n && Av(r.units),
  );
  if (r.length) {
    let e = [...r].sort((e, t) => e.units - t.units)[0],
      t = [...new Set(r.map((e) => e.units))].sort((e, t) => e - t);
    return {
      value: e.units,
      origin: Pv(
        `source`,
        `${Fv(e)} · ${e.units} buc/ambalaj.${t.length > 1 ? ` Formele din catalog au ` + t.join(`, `) + ` buc; baza comună folosește minimul pentru a nu subestima costul.` : ``}`,
      ),
    };
  }
  if (n !== `bag`) {
    let r = n === `tray` ? `mini` : `tray`,
      i = Ov.filter(
        (n) =>
          n.family === e && n.volumeMl === t && n.mode === r && Av(n.units),
      ).sort((e, t) => e.units - t.units)[0];
    if (i) {
      let e = jv((i.units * Nv[n]) / Nv[r]);
      return {
        value: e,
        origin: Pv(
          `estimate`,
          `${Fv(i)} · ${i.units} × ${Nv[n]} / ${Nv[r]} = ${e} buc, rotunjit în jos. Proporție între suprafețele tăvițelor; așezarea reală poate diferi.`,
        ),
      };
    }
  }
  let i = Ov.filter((t) => t.family === e && t.mode === n && Av(t.units)),
    a = !i.length;
  a &&
    (i = Ov.filter((e) => e.family === `pet` && e.mode === n && Av(e.units)));
  let o = Iv(i, t),
    s = jv((o.units * o.volumeMl) / t);
  return {
    value: s,
    origin: Pv(
      `estimate`,
      `${Fv(o)} · ${o.units} × ${o.volumeMl} / ${t} = ${s} buc, rotunjit în jos.${a ? ` Reper de flacon PET folosit orientativ pentru borcan; forma nu este verificată.` : ``}`,
    ),
  };
}
function Rv(e, t) {
  let n = Ov.filter((e) => Av(e.units) && Av(e.packsPerPallet)),
    r = n
      .filter(
        (n) =>
          n.family === e.family &&
          n.volumeMl === e.volumeMl &&
          n.mode === t &&
          n.units === e[t],
      )
      .sort((e, t) => e.packsPerPallet - t.packsPerPallet)[0];
  if (r)
    return {
      value: r.units * r.packsPerPallet,
      origin: Pv(
        `source`,
        `${Fv(r)} · ${r.units} buc × ${r.packsPerPallet} ambalaje = ${r.units * r.packsPerPallet} buc/palet.`,
      ),
    };
  let i = n.filter((n) => n.family === e.family && n.mode === t);
  (i.length || (i = n.filter((t) => t.family === e.family)),
    i.length || (i = n));
  let a = [...i].sort(
      (t, n) =>
        Math.abs(t.volumeMl - e.volumeMl) - Math.abs(n.volumeMl - e.volumeMl) ||
        t.units * t.packsPerPallet - n.units * n.packsPerPallet,
    )[0],
    o = e[t],
    s = jv((a.units * a.packsPerPallet * a.volumeMl) / e.volumeMl / o),
    c = s * o;
  return {
    value: c,
    origin: Pv(
      `estimate`,
      `${Fv(a)} · ${a.units} × ${a.packsPerPallet} × ${a.volumeMl} / ${e.volumeMl} buc/palet; ajustat la ${s} ambalaje întregi × ${o} = ${c}. Estimare după volum, fără validarea stivuirii.`,
    ),
  };
}
function zv(e, t, n, r) {
  let i = {
    ...r,
    family: t,
    volumeMl: n,
    bag: null,
    tray: null,
    mini: null,
    origins: {},
    palletUnits: {},
    truckUnits: { ...r?.truckUnits },
  };
  for (let e of kv) {
    let r = Lv(t, n, e);
    ((i[e] = r.value), (i.origins[e] = r.origin));
  }
  let a = Ov.find(
    (e) =>
      e.family === t && e.volumeMl === n && e.mode === `bag` && Av(e.grams),
  );
  ((i.bagGrams =
    a?.grams ?? (t === `jars` ? 100 : n <= 1500 ? 115 : n <= 2e3 ? 125 : 130)),
    (i.origins.bagGrams = a
      ? Pv(`source`, `${Fv(a)} · ${i.bagGrams} g/sac.`)
      : Pv(
          `estimate`,
          `Greutatea grupei apropiate: ${i.bagGrams} g/sac. PET până la 1,5 L: 115 g; 2 L: 125 g; peste 2 L: 130 g. Borcane: 100 g.`,
        )),
    (i.trayGrams = 700),
    (i.miniTrayGrams = 210),
    (i.origins.trayGrams = Pv(
      `source`,
      `CAT-Rigide.xlsx · PET, coloanele D–E: tăviță 800 × 1.200 mm, 700 g.`,
    )),
    (i.origins.miniTrayGrams = Pv(
      `source`,
      `CAT-Rigide.xlsx · PET, coloanele D–E: tăviță 400 × 800 mm, 210 g.`,
    )));
  let o = { ...e.config, ...e.expenseOverrides?.[t] };
  ((i.traySleeveGrams = 0),
    (i.shrinkGrams = o.shrinkGrams ?? Mv((i.bagGrams * i.mini) / i.bag)),
    (i.origins.shrinkGrams =
      o.shrinkGrams == null
        ? Pv(
            `estimate`,
            `Folie termo pentru tăvița mini: ${i.bagGrams} g × ${i.mini} / ${i.bag} = ${i.shrinkGrams} g. Estimare după ambalajul din plastic; grosimea reală nu este cunoscută.`,
          )
        : Pv(
            `existing`,
            `Consumul pe tăviță mini deja configurat în platformă.`,
          )));
  for (let a of kv) {
    let o = Rv(i, a);
    if (
      ((i.palletUnits[a] = o.value),
      (i.origins[`palletUnits.` + a] = o.origin),
      Av(r?.truckUnits?.[a]))
    ) {
      i.origins[`truckUnits.` + a] =
        r?.origins?.[`truckUnits.` + a] ??
        Pv(`existing`, `Capacitatea pe camion deja configurată.`);
      continue;
    }
    let s = e.products.filter(
        (e) => e.family === t && Av(e.volumeMl) && Av(e.truckUnits),
      ),
      c = !s.length;
    c &&
      (s = e.products.filter(
        (e) => e.family === `pet` && Av(e.volumeMl) && Av(e.truckUnits),
      ));
    let l = s.sort(
      (e, t) =>
        Math.abs(e.volumeMl - n) - Math.abs(t.volumeMl - n) ||
        e.truckUnits - t.truckUnits,
    )[0];
    l &&
      ((i.truckUnits[a] = jv((l.truckUnits * l.volumeMl) / n)),
      (i.origins[`truckUnits.` + a] = Pv(
        l.volumeMl === n && !c ? `existing` : `estimate`,
        `Capacitatea reperului ${l.name}: ${l.truckUnits} × ${l.volumeMl} / ${n} = ${i.truckUnits[a]} buc/camion. Capacitatea inițială este comună variantelor; poate fi corectată separat.${c ? ` Aproximare de la flacoane PET la borcane; nu reprezintă o încărcare verificată.` : ``}`,
      )));
  }
  return (
    (i.mini = jv(i.tray / 3)),
    (i.origins.mini = Pv(`estimate`, `Raport standard / mini: 3:1.`)),
    (i.palletUnits.mini = jv(i.palletUnits.tray / i.tray) * 3 * i.mini),
    o.shrinkGrams ?? (i.shrinkGrams = Mv((i.bagGrams * i.mini) / i.bag)),
    i
  );
}
function Bv(e) {
  if (e.packagingCatalog?.referenceVersion === 1) return e;
  let t = structuredClone(e);
  t.packagingCatalog ??= { version: 1, rows: [] };
  let n = new Set([
      ...Ov.map((e) => `${e.family}:${e.volumeMl}`),
      ...t.products
        .filter((e) => [`pet`, `jars`].includes(e.family) && Av(e.volumeMl))
        .map((e) => `${e.family}:${e.volumeMl}`),
      ...t.packagingCatalog.rows
        .filter((e) => [`pet`, `jars`].includes(e.family))
        .map((e) => `${e.family}:${e.volumeMl}`),
    ]),
    r = t.packagingCatalog.rows;
  for (let e of n) {
    let [n, i] = e.split(`:`),
      a = r.find((e) => e.family === n && e.volumeMl === Number(i)),
      o = zv(t, n, Number(i), a);
    a ? Object.assign(a, o) : r.push(o);
  }
  ((t.packagingCatalog.referenceVersion = 1),
    t.packagingCatalog.rows.sort(
      (e, t) => e.family.localeCompare(t.family) || e.volumeMl - t.volumeMl,
    ));
  for (let e of t.products)
    [`pet`, `jars`].includes(e.family) && (e.reviewed = !1);
  return t;
}
function Vv(e, t) {
  let n = e.packagingCatalog?.referenceVersion === 1;
  return {
    ...t,
    miniTrayPrice: t.miniTrayPrice ?? (n ? (t.trayPrice * 210) / 700 : null),
    shrinkPriceKg: t.shrinkPriceKg ?? (n ? t.bagPriceKg : null),
  };
}
function Hv(e) {
  if (!e.packagingCatalog || e.packagingCatalog.correlationVersion === 1)
    return e;
  let t = structuredClone(e);
  for (let e of t.packagingCatalog.rows)
    !e.tray ||
      ![`pet`, `jars`].includes(e.family) ||
      (e.origins?.mini?.kind !== `manual` &&
        (e.mini = Math.max(1, Math.floor(e.tray / 3))),
      e.mini &&
        e.palletUnits?.tray &&
        e.origins?.[`palletUnits.mini`]?.kind !== `manual` &&
        e.origins?.palletUnits?.kind !== `manual` &&
        (e.palletUnits.mini =
          Math.max(1, Math.floor(e.palletUnits.tray / e.tray)) * 3 * e.mini),
      e.origins?.shrinkGrams?.kind === `estimate` &&
        e.bag &&
        e.bagGrams &&
        e.mini &&
        (e.shrinkGrams =
          Math.round(((e.bagGrams * e.mini) / e.bag) * 100) / 100));
  t.packagingCatalog.correlationVersion = 1;
  for (let e of t.products)
    [`pet`, `jars`].includes(e.family) && (e.reviewed = !1);
  return t;
}
function Uv(e) {
  if (!e.packagingCatalog || e.packagingCatalog.standardTrayNoSleeve) return e;
  let t = structuredClone(e);
  t.packagingCatalog.standardTrayNoSleeve = !0;
  for (let e of t.packagingCatalog.rows)
    ((e.traySleeveGrams = 0), e.origins && delete e.origins.traySleeveGrams);
  for (let e of t.products)
    [`pet`, `jars`, `hdpe`].includes(e.family) && (e.reviewed = !1);
  return t;
}
var Wv = { bag: `Sac / husă`, tray: `Tăviță standard`, mini: `Tăviță mini` },
  Gv = { bag: ``, tray: `800 × 1.200mm`, mini: `400 × 800mm` },
  Kv = (e, t) =>
    e.packagingCatalog?.referenceVersion === 1
      ? Wv[t] + (Gv[t] ? ` · ` + Gv[t] : ``)
      : {
          bag: `Sac / husă`,
          tray: `Tăviță carton normală`,
          mini: `Tăviță carton mini`,
        }[t],
  qv = Object.entries(Wv).map(([e, t]) => ({ value: e, label: t })),
  Jv = [`pet`, `jars`, `hdpe`],
  Yv = (e) => e.unit === `buc` && Jv.includes(e.family),
  Xv = (e, t) => !!e.packagingCatalog && Yv(t),
  Zv = (e) => e.defaultPackaging ?? (e.packaging === `tray` ? `tray` : `bag`),
  Qv = (e, t, n = !1) => {
    if (e == null || !Number.isFinite(e) || e < 0 || (n && e <= 0))
      throw Error(`Completează ` + t + ` în Ambalare.`);
    return e;
  };
function $v(e, t) {
  return e.packagingCatalog?.rows.find(
    (e) => e.family === t.family && e.volumeMl === t.volumeMl,
  );
}
function ey(e, t, n) {
  if (!Xv(e, t)) return;
  let r = n ?? Zv(t);
  if (!(r in Wv)) throw Error(`Alege o modalitate de ambalare validă.`);
  let i = $v(e, t),
    a = i?.[r] ?? null;
  return {
    mode: r,
    label: Kv(e, r),
    units: a,
    unitsPerPallet:
      i?.palletUnits?.[r] ??
      t.unitsPerPallet ??
      { ...e.config, ...e.expenseOverrides?.[t.family] }.unitsPallet,
    truckUnits: i?.truckUnits?.[r] ?? t.truckUnits,
  };
}
function ty(e, t, n, r, i, a) {
  let o = ey(e, t, r);
  if (!o) return null;
  (i != null && (o.unitsPerPallet = i), (n = Vv(e, n)));
  let s = $v(e, t),
    c = Qv(
      o.units,
      `bucățile în ` + o.label + ` pentru volumul ` + rv(t.volumeMl),
      !0,
    ),
    l = Qv(n.packagingTax, `taxa pe kilogram de ambalaj`),
    u = {},
    d = 0;
  if (o.mode === `bag`) {
    let e = Qv(s?.bagGrams ?? n.bagGrams, `greutatea sacului / husei`) / 1e3;
    ((u[`Sac / husă`] =
      (e * Qv(n.bagPriceKg, `prețul pe kilogram al sacului / husei`)) / c),
      (d += e / c));
  } else {
    let t = o.mode === `mini`,
      r =
        Qv(
          t
            ? (s?.miniTrayGrams ?? n.miniTrayGrams)
            : (s?.trayGrams ?? n.trayGrams),
          t ? `greutatea tăviței mini` : `greutatea tăviței standard`,
        ) / 1e3;
    ((u[t ? `Tăviță mini` : `Tăviță standard`] =
      Qv(
        t ? n.miniTrayPrice : n.trayPrice,
        t ? `prețul tăviței mini` : `prețul tăviței standard`,
      ) / c),
      (d += r / c));
    let i = Qv(o.unitsPerPallet, `bucățile pe palet`, !0);
    if (i < c)
      throw Error(
        `Bucățile pe palet nu pot fi mai puține decât cele pe tăviță.`,
      );
    let l = a == null ? i : Qv(a, `cantitatea livrată`, !0) / Math.ceil(a / i),
      f = Qv(n.stretchGrams, `stretchul consumat pe palet`) / 1e3,
      p = Qv(n.palletKg, `greutatea paletului`);
    if (
      ((u.Stretch = (f * Qv(n.stretchPriceKg, `prețul stretchului`)) / l),
      (u.Palet = Qv(n.palletPrice, `prețul paletului`) / l),
      (d += (f + p) / l),
      t)
    ) {
      let t =
        Qv(
          e.petCatalogVersion === 1
            ? e.config.shrinkGrams
            : (s?.shrinkGrams ?? n.shrinkGrams),
          `folia termocontractibilă consumată pe tăviță mini`,
        ) / 1e3;
      ((u[`Folie termocontractibilă`] =
        (t * Qv(n.shrinkPriceKg, `prețul foliei termocontractibile`)) / c),
        (d += t / c));
    } else if (
      !e.packagingCatalog?.standardTrayNoSleeve &&
      s?.traySleeveGrams
    ) {
      let e = Qv(s.traySleeveGrams, `husa tăviței standard`) / 1e3;
      ((u[`Husă tăviță standard`] =
        (e * Qv(n.bagPriceKg, `prețul pe kilogram al husei`)) / c),
        (d += e / c));
    }
  }
  return (
    (u[`Taxe ambalaje`] = d * l),
    { spec: o, parts: u, total: Object.values(u).reduce((e, t) => e + t, 0) }
  );
}
var ny = (e) => {
  let t = e.filter((e) => e != null && Number.isInteger(e) && e > 0);
  return t.length && new Set(t).size === 1 ? t[0] : null;
};
function ry(e) {
  e.packagingCatalog ??= { version: 1, rows: [] };
  for (let t of e.products.filter(Yv)) {
    if (
      !t.volumeMl ||
      e.packagingCatalog.rows.some(
        (e) => e.family === t.family && e.volumeMl === t.volumeMl,
      )
    )
      continue;
    let n = e.products.filter(
      (e) => Yv(e) && e.family === t.family && e.volumeMl === t.volumeMl,
    );
    e.packagingCatalog.rows.push(
      e.packagingCatalog.referenceVersion === 1 &&
        [`pet`, `jars`].includes(t.family)
        ? zv(e, t.family, t.volumeMl)
        : {
            family: t.family,
            volumeMl: t.volumeMl,
            bag: ny(
              n
                .filter((e) => e.packaging === `bag` || e.packagingFlags?.bag)
                .map((e) => e.packUnits),
            ),
            tray: ny(
              n
                .filter((e) => e.packaging === `tray` || e.packagingFlags?.tray)
                .map((e) => e.trayUnits ?? e.packUnits),
            ),
            mini: null,
          },
    );
  }
  e.packagingCatalog.rows.sort((e, t) => e.volumeMl - t.volumeMl);
}
function iy(e) {
  if (e.packagingCatalog) return ih(Ev(Uv(iv(Hv(Bv(e))))));
  let t = structuredClone(e);
  ry(t);
  for (let e of t.products.filter(Yv))
    ((e.defaultPackaging = Zv(e)), (e.reviewed = !1));
  return ih(Ev(Uv(iv(Hv(Bv(t))))));
}
var ay = (e, t, n = !1) => {
  if (e == null || !Number.isFinite(e) || e < 0 || (n && e <= 0))
    throw Error(`Completează ${t}.`);
  return e;
};
function oy(e, t) {
  if (t.freightMode === `unknown`)
    throw Error(
      `Precizează dacă transportul până la Focșani este inclus sau separat.`,
    );
  if (t.freightMode === `included`) return 0;
  if (t.octabinSize) {
    let n = Cv(t.octabinSize),
      r = t.octabinsPerShipment ?? n;
    if (!Number.isInteger(r) || r <= 0 || r > n)
      throw Error(`Introdu între 1 și ${n} octabine în această cursă.`);
    let i = ay(t.unitsPerBox, `bucățile într-un octabin`, !0);
    if (!Number.isInteger(i))
      throw Error(`Bucățile într-un octabin trebuie să fie un număr întreg.`);
    return (
      (ay(t.freight, `costul transportului până la Focșani`) *
        (t.freightCurrency === `EUR`
          ? ay(e.config.fx, `cursul EUR/RON`, !0)
          : 1)) /
      (i * r)
    );
  }
  let n = ay(t.unitsPerBox, `bucățile pe ambalaj`, !0),
    r = ay(t.boxesPerPallet, `ambalajele pe palet`, !0);
  if (
    ![n, r, t.palletsPerShipment, t.stackLevels].every(
      (e) => Number.isInteger(e) && Number(e) > 0,
    )
  )
    throw Error(
      `Bucățile, cutiile și paleții trebuie să fie numere întregi pozitive.`,
    );
  let i = n * r,
    a = ay(t.palletsPerShipment, `paleții efectiv transportați`, !0);
  if (a > 26 * t.stackLevels)
    throw Error(
      `Capacitatea acestui transport este de ${26 * t.stackLevels} paleți. Folosește cantitatea unei curse.`,
    );
  return (
    (ay(t.freight, `costul transportului până la Focșani`) *
      (t.freightCurrency === `EUR`
        ? ay(e.config.fx, `cursul EUR/RON`, !0)
        : 1)) /
    (i * a)
  );
}
function sy(e, t) {
  let n = e.caps.find((e) => e.id === t);
  if (!n) throw Error(`Selectează capacul borcanului.`);
  let r =
      ay(n.unitPrice, `prețul de achiziție al capacului`) *
      (n.currency === `EUR` ? ay(e.config.fx, `cursul EUR/RON`, !0) : 1),
    i = oy(e, n);
  return { acquisition: r, transport: i, total: r + i };
}
function cy(e, t) {
  return sy(e, t).total;
}
function ly(e, t) {
  let n = e.preforms.find((e) => e.id === t);
  if (!n) throw Error(`Selectează preforma.`);
  if (e.schemaVersion === 2) {
    let t = py(e, n);
    if (!t.selected) throw Error(t.error);
    return t.selected;
  }
  let r = e.suppliers.find((e) => e.id === n.supplierId),
    i = ay(n.eurKg ?? Rm(r, n.neck), `prețul preformei în €/kg`, !0),
    a = n.grams * i,
    o = oy(e, n);
  return {
    eur1000: a,
    inboundUnit: o,
    netUnit: (a * e.config.fx) / 1e3 + o,
    grams: n.grams,
    supplier: r?.name || ``,
  };
}
function uy(e, t, n) {
  let r = Um(
      e.suppliers.find((e) => e.id === n.supplierId),
      t.neck,
      n,
    ),
    i = r.source !== `own`;
  if (r.price == null) return null;
  let a = ay(r.price, `prețul furnizorului`, !0),
    { basis: o, currency: s } = r,
    c = a * (o === `kg` ? t.grams : 1);
  return {
    eur1000: s === `EUR` ? c : c / ay(e.config.fx, `cursul EUR/RON`, !0),
    raw1000: c,
    currency: s,
    basis: o,
    price: a,
    usesDefault: i,
    usesStandard: r.source === `standard`,
  };
}
function dy(e, t, n) {
  let r = e.suppliers.find((e) => e.id === n.supplierId),
    i = {
      ...t,
      ...n,
      unitsPerBox: n.unitsPerBox ?? t.unitsPerBox,
      boxesPerPallet: n.boxesPerPallet ?? t.boxesPerPallet,
      ...(n.inheritShipping
        ? {
            freightMode: km(r),
            freight: r?.freight ?? null,
            freightCurrency: r?.freightCurrency || `EUR`,
            palletsPerShipment: r?.palletsPerShipment ?? t.palletsPerShipment,
            stackLevels: r?.stackLevels ?? 2,
          }
        : {}),
    };
  if (e.preformLogisticsVersion === 1) {
    let r = e.preformCatalogVersion === 1 ? (n.octabinSize ?? Tv(t)) : Tv(t);
    return {
      ...i,
      unitsPerBox:
        e.preformCatalogVersion === 1 ? n.unitsPerBox : t.unitsPerBox,
      octabinSize: r,
      boxesPerPallet: 1,
      stackLevels: Sv(r),
      octabinsPerShipment: n.inheritShipping
        ? Cv(r)
        : (n.octabinsPerShipment ?? Cv(r)),
    };
  }
  let { octabinSize: a, octabinsPerShipment: o, ...s } = i;
  return s;
}
function fy(e, t) {
  let n = (e) => e.trim().toLowerCase().replace(/\s+/g, ``),
    r = new Set(
      e.preforms
        .filter(
          (e) =>
            n(e.neck) === n(t.neck) &&
            e.grams === t.grams &&
            n(e.color) === n(t.color),
        )
        .map((e) => e.id),
    ),
    i = [],
    a = [];
  for (let n of e.preformOffers || []) {
    let o = e.suppliers.find((e) => e.id === n.supplierId);
    if (!n.active || !r.has(n.preformId) || !o || o.active === !1) continue;
    let s = e.preforms.find((e) => e.id === n.preformId),
      c = `price`;
    try {
      let r = uy(e, s, n);
      if (!r)
        throw Error(
          `Completează tariful acestei preforme sau tariful preluat de la furnizor.`,
        );
      c = `shipping`;
      let a = oy(e, dy(e, s, n));
      i.push({
        eur1000: r.eur1000,
        inboundUnit: a,
        netUnit: (r.eur1000 * ay(e.config.fx, `cursul EUR/RON`, !0)) / 1e3 + a,
        grams: t.grams,
        supplier: Am(o),
        supplierId: o.id,
        preformId: n.preformId,
        offerId: n.id,
      });
    } catch (e) {
      a.push({
        supplier: Am(o),
        supplierId: o.id,
        preformId: n.preformId,
        offerId: n.id,
        stage: c,
        error: e.message,
      });
    }
  }
  return (
    i.sort(
      (e, t) => t.netUnit - e.netUnit || e.offerId.localeCompare(t.offerId),
    ),
    { candidates: i, incomplete: a, maximum: a.length ? null : i[0] || null }
  );
}
function py(e, t, n = fy(e, t)) {
  let r = qm(t),
    i = r ? e.suppliers.find((e) => e.id === t.preferredSupplierId) : void 0,
    a = r
      ? n.incomplete.filter((e) => e.supplierId === t.preferredSupplierId)
      : n.incomplete,
    o = r
      ? (n.candidates.find((e) => e.supplierId === t.preferredSupplierId) ??
        null)
      : n.maximum,
    s = ``;
  return (
    r && !i
      ? (s = `Alege din nou furnizorul preferat; furnizorul selectat nu mai există.`)
      : r && i?.active === !1
        ? (s =
            `Furnizorul preferat ` +
            Am(i) +
            ` este inactiv. Alege alt furnizor sau reactivează-l.`)
        : a.length
          ? (s =
              `Completează oferta furnizorului: ` +
              a.map((e) => e.supplier + `: ` + e.error).join(`; `))
          : o ||
            (s = r
              ? `Furnizorul preferat nu mai oferă această preformă. Alege alt furnizor sau reactivează asocierea.`
              : `Completează cel puțin un preț de furnizor pentru această preformă.`),
    { ...n, manual: r, selected: s ? null : o, error: s, blocking: a }
  );
}
function my(e, t, n = 1e3) {
  let r = O_(e, t, n);
  if (r) {
    let { rule: e, machine: t } = r;
    return {
      hourlyOutput: e.hourlyOutput ?? t.hourlyOutput,
      operators: t.operators,
      energyKw: t.energyKw,
      production: {
        machineId: t.id,
        machineName: t.name,
        ruleId: e.id,
        ruleName: e.name,
        quantity: n,
        hourlyOutput: e.hourlyOutput ?? t.hourlyOutput,
      },
    };
  }
  let i = e.categories[t.family];
  if (e.schemaVersion !== 2)
    return {
      hourlyOutput: t.hourlyOutput ?? i.hourlyOutput,
      operators: t.operators ?? i.operators,
      energyKw: t.energyKw ?? i.energyKw,
    };
  let a = e.machines?.find((e) => e.id === t.machineId);
  if (!a || !a.active) throw Error(`Alege un utilaj activ în Produse.`);
  if (!a.families.includes(t.family))
    throw Error(`Utilajul ales nu este alocat acestei familii de produse.`);
  if (a.outputUnit && a.outputUnit !== t.unit && t.hourlyOutput == null)
    throw Error(
      `Completează productivitatea proprie produsului în ` +
        t.unit +
        `/oră; utilajul este configurat în ` +
        a.outputUnit +
        `/oră.`,
    );
  return {
    hourlyOutput: t.hourlyOutput ?? a.hourlyOutput,
    operators: t.operators ?? a.operators,
    energyKw: t.energyKw ?? a.energyKw,
  };
}
function hy(e, t, n) {
  let r = e.categories[t.family],
    i = e.counties.find((e) => e.id === n.county);
  if (!i) throw Error(`Selectează județul.`);
  let a = e.policyOverrides[`${n.county}:${t.family}`]?.[n.segment],
    o =
      (t.markupOverridesQuantity ? t.markup[n.segment] : null) ??
      C_(e, t, n) ??
      t.markup[n.segment] ??
      a ??
      (r.rateSource === `county` ? i.rates[n.segment] : r.rates[n.segment]);
  return (
    ay(o, `adaosul pentru această categorie comercială`),
    r.rateMode === `compound`
      ? ay(r.distributionFactor, `factorul de distribuție`, !0) * (1 + o) - 1
      : o
  );
}
function gy(e, t, n) {
  return _y(e, t, n, !1);
}
function _y(e, t, n, r) {
  let i = {
    ok: !1,
    net: 0,
    gross: 0,
    display: 0,
    material: 0,
    processing: 0,
    packaging: 0,
    overhead: 0,
    base: 0,
    freight: 0,
    accessories: 0,
    capCost: 0,
    markup: 0,
    formula: ``,
    preformEur1000: null,
    inboundUnit: 0,
    reviewed: t.reviewed,
  };
  try {
    if (!t.active) throw Error(`Produs inactiv.`);
    if (
      n.quantity != null &&
      (!Number.isFinite(n.quantity) ||
        n.quantity <= 0 ||
        n.quantity > 1e9 ||
        (t.unit !== `kg` && !Number.isInteger(n.quantity)))
    )
      throw Error(`Introdu o cantitate validă pentru acest produs.`);
    let a = { ...e.config, ...e.expenseOverrides?.[t.family] },
      o = e.categories[t.family],
      s = t.model || o.model;
    if (
      ((i.packing = ey(e, t, n.packaging)),
      ay(a.fx, `cursul EUR/RON`, !0),
      !r && (ay(a.vat, `TVA-ul`), a.vat > 1))
    )
      throw Error(`TVA invalid.`);
    if (!Number.isInteger(a.rounding) || a.rounding < 2 || a.rounding > 6)
      throw Error(`Alege între 2 și 6 zecimale.`);
    let c =
        s === `purchase`
          ? 1
          : 1 + ay(a.scrapPer1000, `rebuturile la 1.000 produse bune`) / 1e3,
      l = 0,
      u = 0,
      d = 0,
      f = null,
      p = 0,
      m = 0,
      h = 0,
      g = 0;
    if (s === `purchase`) l = ay(t.acquisition, `prețul de achiziție`);
    else {
      if (s === `pet`) {
        let n = ly(e, t.preformId || ``);
        ((l = n.netUnit * c),
          (f = n.eur1000),
          (p = n.inboundUnit * c),
          (i.supplier = n.supplier));
      } else
        l =
          (t.unit === `kg` ? 1 : ay(t.grams, `gramajul`, !0) / 1e3) *
          ay(t.materialEurKg ?? o.materialEurKg, `materia primă în €/kg`, !0) *
          a.fx *
          c;
      let r = my(e, t, n.quantity ?? 1e3);
      r.production && (i.production = r.production);
      let _ = ay(r.hourlyOutput, `productivitatea netă pe oră`, !0),
        v = ay(r.operators, `operatorii alocați utilajului`),
        y = ay(r.energyKw, `consumul utilajului`),
        b =
          ((ay(a.salary, `salariul lunar`) / ay(a.days, `zilele de lucru`, !0) +
            ay(a.meal, `bonurile de masă`)) /
            ay(a.hours, `orele de lucru`, !0)) *
          v;
      if (
        ((m = ((a.salary / a.days / a.hours) * v) / _),
        (h = ((a.meal / a.hours) * v) / _),
        (g = (y * ay(a.electricity, `tariful energiei`)) / _),
        (u = (b + y * a.electricity) / _),
        Xv(e, t))
      ) {
        let r = ty(
          e,
          t,
          a,
          n.packaging,
          e.transportPolicy && n.delivery === `pallex`
            ? uv(e, t, ov(t, n.packaging))
            : void 0,
          e.transportPolicy && n.delivery === `pallex`
            ? (n.quantity ?? 1e3)
            : void 0,
        );
        ((d = r.total), (i.packagingDetails = r.parts));
      } else if (e.schemaVersion === 2 && t.packagingFlags) {
        let e = t.packagingFlags;
        t.packaging === `manual`
          ? (d = ay(t.packagingCost, `costul ambalării pe unitate`))
          : (e.bag &&
              (d +=
                ((ay(a.bagGrams, `gramajul sacului`) / 1e3) *
                  (ay(a.bagPriceKg, `prețul foliei de ambalare`) +
                    ay(a.packagingTax, `taxa de ambalare`))) /
                ay(t.packUnits, `bucățile în sac`, !0)),
            e.tray &&
              (d +=
                (ay(a.trayPrice, `prețul tăviței`) +
                  (ay(a.trayGrams, `gramajul tăviței`) / 1e3) *
                    ay(a.packagingTax, `taxa de ambalare`)) /
                ay(t.trayUnits, `bucățile pe tăviță`, !0)));
        let n =
          e.stretch || e.pallet
            ? ay(t.unitsPerPallet ?? a.unitsPallet, `bucățile pe palet`, !0)
            : 1;
        (e.stretch &&
          (d +=
            ((ay(a.stretchGrams, `stretchul pe palet`) / 1e3) *
              (ay(a.stretchPriceKg, `prețul stretchului`) +
                ay(a.packagingTax, `taxa de ambalare`))) /
            n),
          e.pallet &&
            (d +=
              (ay(a.palletPrice, `prețul paletului`) +
                ay(a.palletKg, `greutatea paletului`) *
                  ay(a.packagingTax, `taxa de ambalare`)) /
              n));
      } else {
        if (t.packaging === `manual`)
          d = ay(t.packagingCost, `ambalarea pe unitate`);
        else {
          let e = ay(t.packUnits, `bucăți în ambalaj`, !0);
          d =
            t.packaging === `bag`
              ? ((a.bagGrams / 1e3) * (a.bagPriceKg + a.packagingTax)) / e
              : (a.trayPrice + (a.trayGrams / 1e3) * a.packagingTax) / e;
        }
        ((d +=
          ((a.stretchGrams / 1e3) * (a.stretchPriceKg + a.packagingTax)) /
          ay(a.unitsPallet, `unități/palet`, !0)),
          t.includePallet &&
            (d +=
              (a.palletPrice + a.palletKg * a.packagingTax) / a.unitsPallet));
      }
    }
    let _ =
        s === `purchase`
          ? 0
          : (u + d) *
            ay(a.productionOverhead, `cheltuielile indirecte de producție`),
      v = t.formula || o.formula,
      y = t.family === `jars` ? cy(e, t.capId || ``) : 0;
    if (t.family === `jars` && !/\bcapac\b/.test(v))
      throw Error(`Formula borcanelor trebuie să includă variabila capac.`);
    let b = s === `purchase` ? l : (l - p) / c,
      x = l - b - p,
      S = yv(o, t),
      C = new Set(v.match(/[a-z_]+/g) || []),
      w = {
        material: l,
        material_net: b,
        rebuturi: x,
        transport_intrare: p,
        productie: u + _,
        salarii: m,
        bonuri: h,
        energie: g,
        indirecte_productie: _,
        ambalare: d,
        capac: y,
        indirecte: C.has(`indirecte`)
          ? ay(a.indirect, `cheltuielile indirecte generale`)
          : 0,
        profit: C.has(`profit`) ? ay(a.profit, `profitul inclus în bază`) : 0,
        rebut: c,
        achizitie: t.acquisition || 0,
        gramaj: Xm(e, t) || 0,
        curs: a.fx,
        ...Object.fromEntries(
          S.map((e) => [e.key, C.has(e.key) ? ay(e.value, e.label) : 0]),
        ),
      },
      T = _v(v, w);
    if (t.family === `jars` && _v(v, { ...w, capac: y + Math.max(1, y) }) <= T)
      throw Error(
        `Formula trebuie să preia costul capacului și transportul lui. Capacul nu contribuie pozitiv la preț.`,
      );
    let E = 0,
      D = 0;
    if (!r) {
      let r = e.counties.find((e) => e.id === n.county);
      if (!r) throw Error(`Selectează județul.`);
      let o = n.locality
        ? e.localities?.find(
            (e) => e.id === n.locality && e.countyId === n.county,
          )
        : null;
      if (n.locality && !o)
        throw Error(
          `Localitatea selectată nu aparține județului sau nu mai există în ediție.`,
        );
      let s = o?.distance ?? r.distance;
      if (n.delivery !== `exw` && e.transportPolicy)
        E = fv(e, t, a, n.delivery, s, ov(t, n.packaging), n.quantity ?? 1e3);
      else if (n.delivery !== `exw`) {
        let e = ay(
          i.packing?.truckUnits ?? t.truckUnits,
          `cantitatea pe camion`,
          !0,
        );
        (n.delivery === `truck` && (E = (s * a.truckKm * a.truckReturn) / e),
          n.delivery === `tir` &&
            (E = (s * a.tirKm) / (e * a.tirCapacityFactor)),
          n.delivery === `pallex` &&
            (E =
              (a.pallexRate * s) /
              30 /
              ay(
                i.packing?.unitsPerPallet ?? a.unitsPallet,
                `unități/palet`,
                !0,
              )));
      }
      if (
        n.segment === `retail` &&
        (t.family === `pet` || t.family === `hdpe`)
      ) {
        let n = nh(t, !0),
          r = rh(e, t);
        (n.cap && (D += ay(r.cap, `costul capacului în Capace & mânere PF`)),
          n.handle &&
            (D += ay(r.handle, `costul mânerului în Capace & mânere PF`)));
      }
    }
    let O = r ? 0 : hy(e, t, n),
      ee = T * (1 + O) + E + D;
    ay(ee, `prețul final`);
    let te = tv(ee, a.rounding),
      k = r ? te : tv(te * (1 + a.vat)),
      A = {},
      j = ``;
    try {
      let e = {
          "Materie primă": b,
          "Rebuturi material": x,
          "Transport materie primă": p,
        },
        n = {
          Salarii: m,
          "Bonuri de masă": h,
          "Energie electrică": g,
          "Indirecte de producție": _,
        },
        r = vv(
          v,
          { ...w, indirecte: 0, profit: 0 },
          {
            material: e,
            material_net: { "Materie primă": b },
            rebuturi: { "Rebuturi material": x },
            transport_intrare: { "Transport materie primă": p },
            productie: n,
            salarii: { Salarii: m },
            bonuri: { "Bonuri de masă": h },
            energie: { "Energie electrică": g },
            indirecte_productie: { "Indirecte de producție": _ },
            ambalare: i.packagingDetails || { Ambalare: d },
            capac: { "Capac borcan": y },
            achizitie: { "Achiziție produs": t.acquisition || 0 },
            ...Object.fromEntries(
              S.map((e) => [e.key, { [e.label]: w[e.key] }]),
            ),
          },
        );
      A = r.parts;
      let a = Object.values(A).reduce((e, t) => e + t, 0);
      Math.abs(r.value - a) > 1e-10 &&
        (A[`Alte valori din formulă`] = r.value - a);
      let o = _v(v, { ...w, profit: 0 });
      ((A[`Indirecte generale`] = o - r.value),
        (A[`Profit în formula de bază`] = T - o));
    } catch {
      ((A = { "Formula de bază": T }),
        (j = `Formula personalizată nu permite separarea exactă a componentelor. Este afișată integral, fără ponderi estimate.`));
    }
    return (
      (A[`Adaos comercial`] = T * O),
      (A[`Transport livrare`] = E),
      (A[`Accesorii incluse`] = D),
      (A.Rotunjire = te - ee),
      {
        ...i,
        ok: !0,
        rawNet: ee,
        net: te,
        gross: k,
        breakdown: A,
        breakdownNote: j,
        variables: w,
        display: n.segment === `retail` ? k : te,
        material: l,
        processing: u,
        packaging: d,
        overhead: _,
        base: T,
        freight: E,
        accessories: D,
        capCost: y,
        markup: O,
        formula: v,
        preformEur1000: f,
        inboundUnit: p,
      }
    );
  } catch (e) {
    return {
      ...i,
      error: e instanceof Error ? e.message : `Calcul indisponibil.`,
    };
  }
}
function vy(e, t, n) {
  return {
    petGroupId: e.petGroupId,
    petUsual: e.petUsual,
    priceDecimals: n?.config.rounding ?? 4,
    id: e.id,
    name: vh(e.name),
    family: e.family,
    unit: e.unit,
    neck: vh(e.neck),
    grams: n ? Xm(n, e) : e.grams,
    volumeMl: e.volumeMl,
    packUnits: t.packing ? t.packing.units : e.packUnits,
    packaging: t.packing?.mode,
    packagingLabel: t.packing?.label,
    packagingOptions: n && Xv(n, e) ? qv : [],
    reviewed: e.reviewed,
    price: t.ok
      ? { ok: !0, net: t.net, gross: t.gross, display: t.display }
      : { ok: !1, error: `Preț indisponibil. Contactează administratorul.` },
  };
}
function yy(e, t, n) {
  return _y(
    e,
    t,
    {
      county: ``,
      segment: `distributor`,
      delivery: `exw`,
      packaging: n,
      quantity: 1e3,
    },
    !0,
  );
}
var by = [`buc`, `kg`, `rolă`, `set`];
function xy(e, t) {
  if (Ym(e) && (e.unit !== `buc` || t !== `buc`))
    throw Error(`PET-urile și borcanele PET se vând doar la bucată.`);
  if (t === e.unit) return 1;
  let n = e.unitSpecs;
  if (!n?.verified)
    throw Error(
      `Administratorul trebuie să valideze conversiile acestui produs.`,
    );
  let r = {
      buc: 1,
      kg: n.pieceGrams && n.pieceGrams > 0 ? 1e3 / n.pieceGrams : null,
      rolă: n.piecesPerRoll,
      set: n.piecesPerSet,
    },
    i = r[e.unit],
    a = r[t];
  if (
    !i ||
    !a ||
    !Number.isFinite(i) ||
    !Number.isFinite(a) ||
    i <= 0 ||
    a <= 0
  )
    throw Error(`Lipsește conversia verificată ` + e.unit + ` → ` + t + `.`);
  return a / i;
}
function Sy(e, t, n) {
  if (
    !Number.isFinite(t) ||
    t <= 0 ||
    t > 1e9 ||
    (n !== `kg` && !Number.isInteger(t))
  )
    throw Error(`Cantitate invalidă în ` + n + `.`);
  let r = xy(e, n),
    i = t * r,
    a = Math.round(i);
  if (i > 1e9 || !Number.isFinite(i))
    throw Error(`Cantitate prea mare după conversie.`);
  if (e.unit !== `kg` && Math.abs(i - a) > 1e-7)
    throw Error(
      `Cantitatea aleasă înseamnă ` +
        i.toFixed(4) +
        ` ` +
        e.unit +
        `. Alege un multiplu întreg al unității de bază.`,
    );
  return { factor: r, quantity: e.unit === `kg` ? i : a };
}
function Cy(e) {
  return by.filter((t) => {
    try {
      return (xy(e, t), !0);
    } catch {
      return !1;
    }
  });
}
function wy(e, t, n, r = t.unit) {
  try {
    let i = Sy(t, n.quantity ?? 1e3, r),
      a = gy(e, t, { ...n, quantity: i.quantity });
    if (!a.ok || i.factor === 1) return a;
    let o = i.factor,
      s = (a.rawNet ?? a.net - (a.breakdown?.Rotunjire ?? 0)) * o,
      c = tv(s, e.config.rounding),
      l = tv(c * (1 + e.config.vat)),
      u = (e) =>
        e && Object.fromEntries(Object.entries(e).map(([e, t]) => [e, t * o])),
      d = u(a.breakdown);
    return (
      d && (d.Rotunjire = c - s),
      {
        ...a,
        rawNet: s,
        net: c,
        gross: l,
        display: n.segment === `retail` ? l : c,
        breakdown: d,
        packagingDetails: u(a.packagingDetails),
        material: a.material * o,
        processing: a.processing * o,
        packaging: a.packaging * o,
        overhead: a.overhead * o,
        base: a.base * o,
        freight: a.freight * o,
        accessories: a.accessories * o,
        capCost: a.capCost * o,
        inboundUnit: a.inboundUnit * o,
      }
    );
  } catch (r) {
    return { ...gy(e, { ...t, active: !1 }, n), error: r.message };
  }
}
function Ty(e, t, n, r = t.unit, i) {
  let a = i ?? wy(e, t, n, r);
  return {
    ...vy(t, a, e),
    unit: r,
    baseUnit: t.unit,
    unitOptions: Cy(t),
    unitSpecs: Ym(t) ? void 0 : t.unitSpecs,
    flexCategoryId: t.flexCategoryId,
    price: a.ok
      ? { ok: !0, net: a.net, gross: a.gross, display: a.display }
      : {
          ok: !1,
          error:
            a.error?.includes(`convers`) ||
            a.error?.includes(`Cantitat`) ||
            a.error?.includes(`multiplu`)
              ? a.error
              : `Preț indisponibil. Contactează administratorul.`,
        },
  };
}
var Ey = (e) =>
  e
    .normalize(`NFD`)
    .replace(/[\u0300-\u036f]/g, ``)
    .toLowerCase()
    .replace(/[^a-z0-9.,]+/g, ` `)
    .trim();
function Dy(e) {
  let t = Ey(e);
  return /^(buc|bucata|bucati|pcs|pc)$/.test(t)
    ? `buc`
    : /^(kg|kilogram|kilograme)$/.test(t)
      ? `kg`
      : /^(rola|role|roll)$/.test(t)
        ? `rolă`
        : /^(set|seturi)$/.test(t)
          ? `set`
          : null;
}
function Oy(e) {
  if (typeof e == `number`) return Number.isFinite(e) ? e : null;
  let t = String(e ?? ``)
    .trim()
    .replace(/\s/g, ``);
  if (
    !t ||
    (t.includes(`,`)
      ? (t = t.replace(/\./g, ``).replace(`,`, `.`))
      : /^\d{1,3}(\.\d{3})+$/.test(t) && (t = t.replace(/\./g, ``)),
    !/^-?\d+(\.\d+)?$/.test(t))
  )
    return null;
  let n = Number(t);
  return Number.isFinite(n) ? n : null;
}
v_({
  county: m_().nullable(),
  locality: m_().nullable(),
  segment: S_([
    `representative`,
    `distributor`,
    `large`,
    `medium`,
    `small`,
    `retail`,
  ]).nullable(),
  delivery: S_([`exw`, `truck`, `tir`, `pallex`]).nullable(),
  questions: __(m_().max(1e3)).max(20),
  rows: __(
    v_({
      description: m_().min(1).max(1e3),
      quantity: h_().finite().positive().max(1e9).nullable(),
      unit: q_.nullable(),
      oldPrice: h_().finite().min(0).max(1e9).nullable(),
      oldCurrency: S_([`EUR`, `RON`]).nullable(),
      oldUnit: q_.nullable(),
      oldVatMode: S_([`net`, `gross`]).nullable(),
      oldVatRate: h_().min(0).max(1).nullable(),
    }),
  ).max(100),
});
function ky(e, t) {
  let n = Ey(e),
    r = n.split(/\s+/).filter((e) => e.length > 2),
    i = n.match(/(\d+(?:[.,]\d+)?)\s*(ml|litri|litru|l)\b/),
    a = i ? Number(i[1].replace(`,`, `.`)) * (i[2] === `ml` ? 1 : 1e3) : null,
    o = n.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|grame)\b/),
    s = o ? Number(o[1].replace(`,`, `.`)) : null,
    c = (e
      .toUpperCase()
      .replace(/\s/g, ``)
      .match(/PCO1810|PCO1881|BRC38|BRC48|28\/410|18\/410|OIL29\/21/) || [])[0],
    l = /borcan/.test(n)
      ? `jars`
      : /\bpet\b/.test(n)
        ? `pet`
        : /flacon.*polietilen|flacon.*\bpe\b/.test(n)
          ? `hdpe`
          : /menajer|saci|pungi|plicuri|sacose|folie|folii/.test(n)
            ? `film`
            : null;
  return t
    .filter(
      (e) =>
        (s == null || e.grams === s) &&
        (!c || e.neck.toUpperCase().replace(/\s/g, ``) === c) &&
        (!l || e.family === l) &&
        (!a || e.volumeMl === a || e.family === `film`),
    )
    .map((e) => {
      let t = Ey(e.name + ` ` + e.neck);
      return {
        id: e.id,
        name: e.name,
        score:
          t === n
            ? 100
            : r.reduce((e, n) => e + +!!t.includes(n), 0) +
              (a === e.volumeMl ? 5 : 0),
      };
    })
    .filter((e) => e.score > 0)
    .sort((e, t) => t.score - e.score)
    .slice(0, 12);
}
var Ay = h_().finite().positive().max(1e9).nullable(),
  jy = v_({
    key: m_().max(100),
    id: m_().min(1).max(100),
    quantity: h_().finite().positive().max(1e9),
    unit: q_,
    packaging: U_.optional(),
    sourceName: m_().max(1e3).default(``),
    oldPrice: h_().finite().min(0).max(1e9).nullable().default(null),
    oldCurrency: S_([`EUR`, `RON`]).nullable().default(null),
    oldUnit: q_.nullable().default(null),
    oldVatMode: S_([`net`, `gross`]).nullable().default(null),
    oldVatRate: h_().finite().min(0).max(1).nullable().default(null),
    sourceUnitsPerOfferUnit: Ay.default(null),
    confirmed: x_(!0),
  });
v_({
  editionId: m_().max(100),
  historicalEdition: g_().default(!1),
  context: $_,
  rows: __(jy).min(1).max(100),
});
function My(e, t, n) {
  if (e.oldPrice == null)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue: `Preț vechi necompletat.`,
    };
  if (!e.oldCurrency || !e.oldUnit || !e.oldVatMode)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue: `Clarifică moneda, unitatea și TVA-ul prețului vechi.`,
    };
  if (e.oldVatMode === `gross` && e.oldVatRate == null)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue: `Completează cota TVA a prețului vechi.`,
    };
  let r = e.oldUnit === e.unit ? 1 : e.sourceUnitsPerOfferUnit;
  if (r == null)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue: `Completează conversia produsului furnizorului actual. Poate avea alt gramaj sau alt număr de bucăți / rolă.`,
    };
  let i =
      (e.oldPrice * (e.oldCurrency === `EUR` ? n : 1) * r) /
      (e.oldVatMode === `gross` ? 1 + e.oldVatRate : 1),
    a = t - i;
  return { oldNet: i, difference: a, percent: i ? a / i : null, issue: null };
}
var Ny = (e) => e.petGroupId || e.id,
  Py = (e) =>
    vh(e.name) +
    (e.family === `pet`
      ? ` · ` +
        e.neck +
        (e.grams == null
          ? ``
          : ` · ` +
            new Intl.NumberFormat(`ro-RO`, { maximumFractionDigits: 3 }).format(
              e.grams,
            ) +
            ` g`)
      : ``),
  Fy = (e) => e.family !== `pet` || e.petUsual !== !1;
function Iy(e, t) {
  return e.products
    .filter((e) => e.family === `pet` && Ny(e) === Ny(t))
    .sort((e, t) => (e.grams ?? 0) - (t.grams ?? 0));
}
function Ly(e) {
  let t = new Map();
  for (let n of e) {
    let e = n.family === `pet` ? Ny(n) : n.id,
      r = t.get(e);
    (!r ||
      (!r.active && n.active) ||
      (r.active === n.active && !Fy(r) && Fy(n))) &&
      t.set(e, n);
  }
  return [...t.values()].sort(
    (e, t) =>
      e.family.localeCompare(t.family) ||
      (e.volumeMl ?? 0) - (t.volumeMl ?? 0) ||
      e.neck.localeCompare(t.neck),
  );
}
function Ry(e, t, n, r) {
  let i = e.products.find((e) => e.id === t),
    a = e.preforms.find((e) => e.id === n);
  if (!i || i.family !== `pet` || !a)
    throw Error(`Alege un produs PET și o preformă existentă.`);
  if (Fm(i.neck) !== Fm(a.neck))
    throw Error(
      `Filetul preformei trebuie să corespundă produsului. Pentru alt filet, adaugă un produs separat.`,
    );
  i.petGroupId ??= i.id;
  let o = Iy(e, i).find((e) => e.preformId === n);
  if (o) return ((o.active = !0), o.id);
  if (e.products.some((e) => e.id === r))
    throw Error(`Identificator de variantă deja folosit.`);
  return (
    e.products.push({
      ...structuredClone(i),
      id: r,
      petGroupId: i.petGroupId,
      petUsual: !1,
      grams: a.grams,
      preformId: a.id,
      neck: a.neck,
      reviewed: !1,
      active: !0,
    }),
    r
  );
}
function zy(e, t, n, r) {
  let i = e.products.find((e) => e.id === t);
  if (i)
    for (let t of i.family === `pet` ? Iy(e, i) : [i])
      ((t[n] = r), n === `volumeMl` && (t.reviewed = !1));
}
function By(e, t, n, r = ``, i = `all`, a = `all`) {
  let o = (e) =>
      e
        .normalize(`NFD`)
        .replace(/[\u0300-\u036f]/g, ``)
        .toLocaleLowerCase(`ro`),
    s = o(r.trim());
  return e
    .filter(
      (e) =>
        t.includes(e.family) &&
        (n || Fy(e)) &&
        (i === `all` || String(e.volumeMl) === i) &&
        (a === `all` || e.neck === a) &&
        o(`${e.name} ${e.neck} ${e.grams ?? ``}`).includes(s),
    )
    .sort(
      (e, n) =>
        t.indexOf(e.family) - t.indexOf(n.family) ||
        (e.volumeMl ?? 0) - (n.volumeMl ?? 0) ||
        e.neck.localeCompare(n.neck) ||
        (e.grams ?? 0) - (n.grams ?? 0) ||
        e.name.localeCompare(n.name),
    );
}
function Vy(e, t) {
  return e.filter((e) => e.price.ok && (e.reviewed || t));
}
function Hy({ className: e, type: t, ...n }) {
  return (0, z.jsx)(`input`, {
    type: t,
    "data-slot": `input`,
    className: hm(
      `h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30`,
      `focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50`,
      `aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40`,
      e,
    ),
    ...n,
  });
}
function Uy({ ...e }) {
  return (0, z.jsx)(Ku, { "data-slot": `select`, ...e });
}
function Wy({ ...e }) {
  return (0, z.jsx)(Xu, { "data-slot": `select-value`, ...e });
}
function Gy({ className: e, size: t = `default`, children: n, ...r }) {
  return (0, z.jsxs)(Ju, {
    "data-slot": `select-trigger`,
    "data-size": t,
    className: hm(
      `flex w-fit items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground`,
      e,
    ),
    ...r,
    children: [
      n,
      (0, z.jsx)(Zu, {
        asChild: !0,
        children: (0, z.jsx)(Ae, { className: `size-4 opacity-50` }),
      }),
    ],
  });
}
function Ky({
  className: e,
  children: t,
  position: n = `item-aligned`,
  align: r = `center`,
  ...i
}) {
  return (0, z.jsx)(ed, {
    children: (0, z.jsxs)(nd, {
      "data-slot": `select-content`,
      className: hm(
        `relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95`,
        n === `popper` &&
          `data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1`,
        e,
      ),
      position: n,
      align: r,
      ...i,
      children: [
        (0, z.jsx)(Jy, {}),
        (0, z.jsx)(md, {
          className: hm(
            `p-1`,
            n === `popper` &&
              `h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1`,
          ),
          children: t,
        }),
        (0, z.jsx)(Yy, {}),
      ],
    }),
  });
}
function qy({ className: e, children: t, ...n }) {
  return (0, z.jsxs)(bd, {
    "data-slot": `select-item`,
    className: hm(
      `relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2`,
      e,
    ),
    ...n,
    children: [
      (0, z.jsx)(`span`, {
        "data-slot": `select-item-indicator`,
        className: `absolute right-2 flex size-3.5 items-center justify-center`,
        children: (0, z.jsx)(wd, {
          children: (0, z.jsx)(ke, { className: `size-4` }),
        }),
      }),
      (0, z.jsx)(Sd, { children: t }),
    ],
  });
}
function Jy({ className: e, ...t }) {
  return (0, z.jsx)(Ed, {
    "data-slot": `select-scroll-up-button`,
    className: hm(`flex cursor-default items-center justify-center py-1`, e),
    ...t,
    children: (0, z.jsx)(Me, { className: `size-4` }),
  });
}
function Yy({ className: e, ...t }) {
  return (0, z.jsx)(Od, {
    "data-slot": `select-scroll-down-button`,
    className: hm(`flex cursor-default items-center justify-center py-1`, e),
    ...t,
    children: (0, z.jsx)(Ae, { className: `size-4` }),
  });
}
var Xy = Object.entries(gh).map(([e, t]) => ({ value: e, label: t }));
function Z({ value: e, onChange: t, options: n, disabled: r = !1, label: i }) {
  return (0, z.jsxs)(Uy, {
    value: e,
    onValueChange: t,
    disabled: r,
    children: [
      (0, z.jsx)(Gy, {
        className: `w-full`,
        "aria-label": i || `Selectează`,
        children: (0, z.jsx)(Wy, {}),
      }),
      (0, z.jsx)(Ky, {
        children: n.map((e) =>
          (0, z.jsx)(qy, { value: e.value, children: vh(e.label) }, e.value),
        ),
      }),
    ],
  });
}
function Q({ label: e, children: t, hint: n }) {
  return (0, z.jsxs)(`label`, {
    className: `field`,
    children: [
      (0, z.jsx)(`span`, { children: e }),
      t,
      n && (0, z.jsx)(`small`, { children: n }),
    ],
  });
}
function Zy({
  value: e,
  onChange: t,
  disabled: n = !1,
  percent: r = !1,
  label: i,
  describedBy: a,
  placeholder: o = `De completat`,
}) {
  let s = (e) =>
      e == null
        ? ``
        : String(Number((e * (r ? 100 : 1)).toFixed(6))).replace(`.`, `,`),
    [c, l] = (0, _.useState)(s(e)),
    [u, d] = (0, _.useState)(!1);
  return (
    (0, _.useEffect)(() => {
      u || l(s(e));
    }, [e, u, r]),
    (0, z.jsx)(Hy, {
      "aria-label": i,
      "aria-describedby": a,
      type: `text`,
      inputMode: `decimal`,
      disabled: n,
      value: c,
      placeholder: o,
      onFocus: (e) => {
        (d(!0), e.target.select());
      },
      onBlur: () => {
        (d(!1), l(s(e)));
      },
      onChange: (e) => {
        let n = e.target.value;
        /^\d*(?:[.,]\d*)?$/.test(n) &&
          (l(n),
          n === ``
            ? t(null)
            : n !== `,` &&
              n !== `.` &&
              t(Number(n.replace(`,`, `.`)) / (r ? 100 : 1)));
      },
    })
  );
}
function $({ unit: e, ...t }) {
  let n = (0, _.useId)();
  return (0, z.jsxs)(`div`, {
    className:
      `number-with-unit` +
      ([`mm`, `ml`, `L`].includes(e) ? ` unit-attached` : ``),
    children: [
      (0, z.jsx)(Zy, {
        ...t,
        describedBy: [t.describedBy, n].filter(Boolean).join(` `),
      }),
      (0, z.jsx)(`span`, { id: n, children: e }),
    ],
  });
}
function Qy({ value: e, onChange: t, ...n }) {
  let [r, i] = (0, _.useState)((e ?? 0) >= 1e3),
    [a, o] = (0, _.useState)(!1);
  return (
    (0, _.useEffect)(() => {
      a || i((e ?? 0) >= 1e3);
    }, [e, a]),
    (0, z.jsx)(`div`, {
      onFocusCapture: () => o(!0),
      onBlurCapture: () => o(!1),
      children: (0, z.jsx)($, {
        ...n,
        value: e == null ? e : e / (r ? 1e3 : 1),
        unit: r ? `L` : `ml`,
        onChange: (e) => t(e == null ? null : e * (r ? 1e3 : 1)),
      }),
    })
  );
}
function $y({ children: e, checked: t, onChange: n, disabled: r = !1 }) {
  return (0, z.jsxs)(`label`, {
    className: `check-label`,
    children: [
      (0, z.jsx)(jh, {
        disabled: r,
        checked: t,
        onCheckedChange: (e) => n(e === !0),
      }),
      (0, z.jsx)(`span`, { children: e }),
    ],
  });
}
function eb({ p: e, up: t, locked: n, cap: r = !1 }) {
  return (0, z.jsxs)(`div`, {
    className: `form-grid`,
    children: [
      (0, z.jsx)(Q, {
        label: `Transport până la Focșani`,
        children: (0, z.jsx)(Z, {
          disabled: n,
          value: e.freightMode,
          onChange: (e) => t(`freightMode`, e),
          options: [
            { value: `unknown`, label: `De precizat` },
            { value: `included`, label: `Inclus în preț` },
            { value: `shipment`, label: `Separat` },
          ],
        }),
      }),
      (0, z.jsx)(Q, {
        label: `Paleți suprapuși`,
        children: (0, z.jsx)(Z, {
          disabled: n || r,
          value: String(e.stackLevels),
          onChange: (e) => t(`stackLevels`, Number(e)),
          options: [
            { value: `2`, label: `Da · 52 paleți/camion` },
            { value: `1`, label: `Nu · 26 paleți/camion` },
          ],
        }),
      }),
      (0, z.jsx)(Q, {
        label: r ? `Capacitate cutie` : `Capacitate bax / octabin`,
        children: (0, z.jsx)($, {
          unit: r ? `buc / cutie` : `buc / bax`,
          disabled: n,
          value: e.unitsPerBox,
          onChange: (e) => t(`unitsPerBox`, e),
        }),
      }),
      (0, z.jsx)(Q, {
        label: `Cutii pe palet`,
        children: (0, z.jsx)($, {
          unit: `cutii / palet`,
          disabled: n,
          value: e.boxesPerPallet,
          onChange: (e) => t(`boxesPerPallet`, e),
        }),
      }),
      e.freightMode === `shipment` &&
        (0, z.jsxs)(z.Fragment, {
          children: [
            (0, z.jsx)(Q, {
              label: `Paleți în această livrare`,
              children: (0, z.jsx)($, {
                unit: `paleți`,
                disabled: n,
                value: e.palletsPerShipment,
                onChange: (e) => t(`palletsPerShipment`, e),
              }),
            }),
            (0, z.jsx)(Q, {
              label: `Moneda transportului`,
              children: (0, z.jsx)(Z, {
                disabled: n,
                value: e.freightCurrency,
                onChange: (e) => t(`freightCurrency`, e),
                options: [
                  { value: `RON`, label: `Lei` },
                  { value: `EUR`, label: `Euro` },
                ],
              }),
            }),
            (0, z.jsx)(Q, {
              label: `Costul transportului pentru capace`,
              hint: `Pentru un camion mixt, introduci numai costul alocat acestui lot de capace.`,
              children: (0, z.jsx)($, {
                unit: e.freightCurrency === `EUR` ? `€` : `lei`,
                label: `Cost transport capace`,
                disabled: n,
                value: e.freight,
                onChange: (e) => t(`freight`, e),
              }),
            }),
            (0, z.jsxs)(`div`, {
              className: `subtle-note`,
              children: [
                U((e.unitsPerBox || 0) * (e.boxesPerPallet || 0), 0),
                ` buc/palet · `,
                U(
                  (e.unitsPerBox || 0) *
                    (e.boxesPerPallet || 0) *
                    e.stackLevels,
                  0,
                ),
                ` buc/stivă`,
              ],
            }),
          ],
        }),
    ],
  });
}
function tb({ value: e, onChange: t, options: n, disabled: r = !1, label: i }) {
  return (0, z.jsx)(`select`, {
    className: `native-choice`,
    value: e,
    disabled: r,
    "aria-label": i || `Selectează`,
    onChange: (e) => t(e.target.value),
    children: n.map((e) =>
      (0, z.jsx)(`option`, { value: e.value, children: vh(e.label) }, e.value),
    ),
  });
}
function nb({ className: e, ...t }) {
  return (0, z.jsx)(`textarea`, {
    "data-slot": `textarea`,
    className: hm(
      `flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40`,
      e,
    ),
    ...t,
  });
}
var rb = (e) =>
  e
    .normalize(`NFD`)
    .replace(/[\u0300-\u036f]/g, ``)
    .trim()
    .toLocaleLowerCase(`ro`);
function ib({
  label: e,
  values: t,
  options: n,
  onChange: r,
  emptyLabel: i = `Toate`,
}) {
  return (0, z.jsxs)(`details`, {
    className: `offer-multi-filter`,
    onBlur: (e) => {
      e.relatedTarget &&
        !e.currentTarget.contains(e.relatedTarget) &&
        (e.currentTarget.open = !1);
    },
    children: [
      (0, z.jsxs)(`summary`, { children: [e, `: `, t.length || i] }),
      (0, z.jsxs)(`div`, {
        className: `offer-multi-options`,
        children: [
          (0, z.jsx)(`button`, {
            onClick: () => r([]),
            children: i === `Niciuna` ? `Golește` : `Toate opțiunile`,
          }),
          n.map((e) =>
            (0, z.jsxs)(
              `label`,
              {
                children: [
                  (0, z.jsx)(`input`, {
                    type: `checkbox`,
                    checked: t.includes(e.value),
                    onChange: (n) =>
                      r(
                        n.target.checked
                          ? [...t, e.value]
                          : t.filter((t) => t !== e.value),
                      ),
                  }),
                  e.label,
                ],
              },
              e.value,
            ),
          ),
        ],
      }),
    ],
  });
}
function ab(e) {
  let t = e.kind === `general`,
    [n, r] = (0, _.useState)(
      Object.keys(e.basket).length
        ? [
            ...new Set(
              e.products.filter((t) => t.id in e.basket).map((e) => e.family),
            ),
          ]
        : [`pet`, `jars`],
    ),
    [i, a] = (0, _.useState)(``),
    [o, s] = (0, _.useState)([]),
    [c, l] = (0, _.useState)([]),
    [u, d] = (0, _.useState)([]),
    [f, p] = (0, _.useState)([e.ctx.segment]),
    [m, h] = (0, _.useState)(!1),
    [g, v] = (0, _.useState)(!1),
    [y, b] = (0, _.useState)(!1),
    [x, S] = (0, _.useState)(!!e.commercial.deliveryCity);
  (0, _.useEffect)(() => {
    if (e.ctx.locality) {
      let t = e.localities.find((t) => t.id === e.ctx.locality);
      (t &&
        !e.commercial.deliveryCity &&
        e.updateCommercial(`deliveryCity`, t.name),
        e.setCtx((e) => ({ ...e, locality: `` })));
    }
  }, [e.ctx.locality]);
  let C = By(e.products, n, !t),
    w = C.filter(
      (e) =>
        (!o.length || t || o.includes(String(e.volumeMl))) &&
        (!c.length || t || c.includes(e.neck)) &&
        (!u.length || t || u.includes(String(e.grams))) &&
        rb(`${e.name} ${e.neck} ${e.grams ?? ``}`).includes(rb(i)),
    ),
    T = Object.fromEntries(
      Vy(By(e.products, n, !1), e.isAdmin).map((t) => [
        t.id,
        e.basket[t.id] ?? e.ctx.quantity ?? 1e3,
      ]),
    ),
    E = t ? T : e.basket,
    D =
      e.step === 2
        ? Object.keys(E)
            .map((t) => e.products.find((e) => e.id === t))
            .filter(Boolean)
        : w,
    O = Object.entries(E).map(([t, n]) => ({
      id: t,
      quantity: n,
      item: e.products.find((e) => e.id === t),
    })),
    ee = t ? f : [e.ctx.segment],
    te = O.some(
      (e) =>
        !e.item?.price.ok ||
        !Number.isFinite(e.quantity) ||
        e.quantity <= 0 ||
        (e.item.unit !== `kg` && !Number.isInteger(e.quantity)),
    ),
    k =
      e.locked &&
      e.data.edition.id !== e.data.activeId &&
      !e.historicalConfirmed,
    A =
      O.length > 0 &&
      O.length <= 500 &&
      !te &&
      !e.busy &&
      !e.dirty &&
      !k &&
      !!ee.length &&
      !!e.title.trim(),
    j = A && e.locked && O.every((e) => e.item.reviewed),
    M = `${O.length} produse · ${ee.length} ${ee.length === 1 ? `listă` : `liste`}`,
    N = (t, n) => {
      let r = n ? [...f, t] : f.filter((e) => e !== t);
      (p(r),
        !r.includes(e.ctx.segment) &&
          r.length &&
          e.setCtx((e) => ({ ...e, segment: r[0] })));
    },
    P = (t) => {
      (e.setKind(t ? `general` : `custom`),
        e.setSpecial(!t),
        e.setStep(1),
        s([]),
        l([]),
        d([]),
        t && (e.setCustomer(``), p([e.ctx.segment])));
    },
    F = (t) =>
      e.setBasket((e) => {
        let n = { ...e };
        return (delete n[t], n);
      }),
    ne = (t) => {
      let n = e.localities.filter(
        (n) =>
          rb(n.name) === rb(t) ||
          rb(
            n.name +
              ` · ` +
              (e.data.counties.find((e) => e.id === n.countyId)?.name || ``),
          ) === rb(t),
      );
      n.length === 1
        ? (e.updateCommercial(`deliveryCity`, n[0].name),
          e.setCtx((e) => ({ ...e, county: n[0].countyId, locality: `` })))
        : e.updateCommercial(`deliveryCity`, t);
    },
    re = Vy(w, e.isAdmin),
    ie = [...new Set(C.map((e) => e.volumeMl).filter((e) => e != null))]
      .sort((e, t) => e - t)
      .map((e) => ({ value: String(e), label: rv(e) })),
    ae = [...new Set(C.map((e) => e.neck).filter(Boolean))]
      .sort()
      .map((e) => ({ value: e, label: e })),
    I = [
      ...new Set(
        C.filter((e) => !o.length || o.includes(String(e.volumeMl)))
          .map((e) => e.grams)
          .filter((e) => e != null),
      ),
    ]
      .sort((e, t) => e - t)
      .map((e) => ({ value: String(e), label: U(e, 2) + ` g` })),
    L = (t) => {
      let n = e.sources?.[t.id];
      if (!n || n.offerUnit !== t.unit) return `—`;
      let r = My(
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
      return r.oldNet == null ? `Necomparabil` : _h(r.oldNet);
    };
  return (0, z.jsxs)(`div`, {
    className:
      `offer-flow price-list-flow offer-workbench` + (g ? ` expanded` : ``),
    children: [
      (0, z.jsxs)(`div`, {
        className: `workbench-mode`,
        children: [
          (0, z.jsxs)(`div`, {
            role: `group`,
            "aria-label": `Mod de ofertare`,
            children: [
              (0, z.jsx)(H, {
                size: `sm`,
                variant: t ? `default` : `outline`,
                "aria-pressed": t,
                onClick: () => P(!0),
                children: `Simplu · listă generală`,
              }),
              (0, z.jsx)(H, {
                size: `sm`,
                variant: t ? `outline` : `default`,
                "aria-pressed": !t,
                onClick: () => P(!1),
                children: `Avansat · selecție`,
              }),
            ],
          }),
          (0, z.jsx)(`span`, { children: e.data.edition.name }),
          (0, z.jsx)(H, {
            size: `sm`,
            variant: `ghost`,
            "aria-pressed": g,
            onClick: () => v((e) => !e),
            children: g ? `Restrânge lista` : `Extinde lista`,
          }),
        ],
      }),
      (0, z.jsxs)(`section`, {
        className: `flow-stage panel`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `workbench-conditions`,
            children: [
              (0, z.jsx)(Q, {
                label: `Județ`,
                children: (0, z.jsx)(tb, {
                  label: `Județul listei`,
                  value: e.ctx.county,
                  onChange: (t) => {
                    (e.setCtx((e) => ({ ...e, county: t, locality: `` })),
                      e.updateCommercial(`deliveryCity`, ``));
                  },
                  options: e.data.counties.map((e) => ({
                    value: e.id,
                    label: e.name,
                  })),
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Transport`,
                children: (0, z.jsx)(tb, {
                  label: `Transportul listei`,
                  value: e.ctx.delivery,
                  onChange: (t) => e.setCtx((e) => ({ ...e, delivery: t })),
                  options: [
                    { value: `tir`, label: `TIR · inclus` },
                    { value: `truck`, label: `Camion · inclus` },
                    { value: `exw`, label: `Ridicare din fabrică` },
                    { value: `pallex`, label: `Pallex · inclus` },
                  ],
                }),
              }),
              (0, z.jsx)(ib, {
                label: `Familii`,
                values: n,
                onChange: (e) => {
                  (r(e), s([]), l([]), d([]));
                },
                emptyLabel: `Niciuna`,
                options: Object.entries(gh).map(([e, t]) => ({
                  value: e,
                  label: t,
                })),
              }),
              !t &&
                (0, z.jsx)(Q, {
                  label: `Categorie client`,
                  children: (0, z.jsx)(tb, {
                    label: `Categoria clientului`,
                    value: e.ctx.segment,
                    onChange: (t) => e.setCtx((e) => ({ ...e, segment: t })),
                    options: Object.entries(hh).map(([e, t]) => ({
                      value: e,
                      label: t,
                    })),
                  }),
                }),
              (0, z.jsx)(H, {
                size: `sm`,
                variant: y ? `secondary` : `outline`,
                onClick: () => b((e) => !e),
                children: `Detalii și valabilitate`,
              }),
            ],
          }),
          t &&
            (0, z.jsxs)(`div`, {
              className: `workbench-segments`,
              role: `group`,
              "aria-label": `Categoriile listelor`,
              children: [
                Object.entries(hh).map(([e, t]) =>
                  (0, z.jsxs)(
                    `label`,
                    {
                      className: f.includes(e) ? `selected` : ``,
                      children: [
                        (0, z.jsx)(`input`, {
                          type: `checkbox`,
                          checked: f.includes(e),
                          onChange: (t) => N(e, t.target.checked),
                        }),
                        t,
                      ],
                    },
                    e,
                  ),
                ),
                (0, z.jsx)(`small`, {
                  children: `Câte un PDF pentru fiecare categorie bifată.`,
                }),
              ],
            }),
          y &&
            (0, z.jsxs)(`div`, {
              className: `workbench-details`,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `form-grid`,
                  children: [
                    !t &&
                      (0, z.jsx)(Q, {
                        label: `Client (opțional)`,
                        children: (0, z.jsx)(Hy, {
                          "aria-label": `Clientul listei`,
                          value: e.customer,
                          onChange: (t) => e.setCustomer(t.target.value),
                          maxLength: 250,
                          placeholder: `Denumirea clientului`,
                          list: `offer-clients`,
                        }),
                      }),
                    (0, z.jsx)(Q, {
                      label: `Titlul listei`,
                      children: (0, z.jsx)(Hy, {
                        value: e.title,
                        onChange: (t) => e.setTitle(t.target.value),
                        maxLength: 250,
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Valabilă până la`,
                      children: (0, z.jsx)(Hy, {
                        "aria-label": `Valabilitatea listei`,
                        type: `date`,
                        value: e.validUntil,
                        onChange: (t) => e.setValidUntil(t.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Cantitate de referință`,
                      children: (0, z.jsx)($, {
                        label: `Cantitate de referință inițială`,
                        unit: `în UM a produsului`,
                        value: e.ctx.quantity ?? 1e3,
                        onChange: (t) =>
                          e.setCtx((e) => ({ ...e, quantity: t ?? 0 })),
                      }),
                    }),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  className: `flow-options`,
                  children: [
                    (0, z.jsxs)(`label`, {
                      children: [
                        (0, z.jsx)(`input`, {
                          type: `checkbox`,
                          checked: x,
                          onChange: (t) => {
                            (S(t.target.checked),
                              t.target.checked ||
                                e.updateCommercial(`deliveryCity`, ``));
                          },
                        }),
                        `Adaugă localitatea`,
                      ],
                    }),
                    (0, z.jsx)(`small`, {
                      children: `Transportul se calculează după județ. Localitățile recunoscute completează județul automat.`,
                    }),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  className: `form-grid`,
                  children: [
                    x &&
                      (0, z.jsx)(Q, {
                        label: `Localitate`,
                        children: (0, z.jsx)(Hy, {
                          "aria-label": `Localitatea de livrare`,
                          list: `offer-localities`,
                          value: e.commercial.deliveryCity,
                          onChange: (e) => ne(e.target.value),
                          maxLength: 250,
                        }),
                      }),
                    e.ctx.delivery !== `exw` &&
                      (0, z.jsx)(Q, {
                        label: `Adresă de livrare (opțional)`,
                        children: (0, z.jsx)(Hy, {
                          value: e.commercial.deliveryAddress,
                          onChange: (t) =>
                            e.updateCommercial(
                              `deliveryAddress`,
                              t.target.value,
                            ),
                          maxLength: 500,
                        }),
                      }),
                    (0, z.jsx)(Q, {
                      label: `Contact / în atenția`,
                      children: (0, z.jsx)(Hy, {
                        value: e.commercial.customerContact,
                        onChange: (t) =>
                          e.updateCommercial(`customerContact`, t.target.value),
                        maxLength: 250,
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Plată`,
                      children: (0, z.jsx)(Hy, {
                        value: e.commercial.paymentTerms,
                        onChange: (t) =>
                          e.updateCommercial(`paymentTerms`, t.target.value),
                        maxLength: 500,
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Termen de livrare`,
                      children: (0, z.jsx)(Hy, {
                        value: e.commercial.deliveryTime,
                        onChange: (t) =>
                          e.updateCommercial(`deliveryTime`, t.target.value),
                        maxLength: 500,
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Condiții de comandă`,
                      children: (0, z.jsx)(nb, {
                        value: e.commercial.orderConditions,
                        onChange: (t) =>
                          e.updateCommercial(`orderConditions`, t.target.value),
                        maxLength: 1e3,
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Observații`,
                      children: (0, z.jsx)(nb, {
                        value: e.notes,
                        onChange: (t) => e.setNotes(t.target.value),
                        maxLength: 3e3,
                      }),
                    }),
                  ],
                }),
                !t &&
                  e.customer &&
                  (0, z.jsx)(`div`, {
                    className: `client-offer-history`,
                    children: e.data.quotes
                      .filter((t) => rb(t.customer || ``) === rb(e.customer))
                      .slice(0, 5)
                      .map((t) =>
                        (0, z.jsxs)(
                          H,
                          {
                            size: `sm`,
                            variant: `outline`,
                            onClick: () => e.onReoffer?.(t.id),
                            children: [`Reofertează `, t.number],
                          },
                          t.id,
                        ),
                      ),
                  }),
              ],
            }),
          (0, z.jsx)(`datalist`, {
            id: `offer-localities`,
            children: e.localities.map((t) =>
              (0, z.jsx)(
                `option`,
                {
                  value:
                    t.name +
                    ` · ` +
                    (e.data.counties.find((e) => e.id === t.countyId)?.name ||
                      ``),
                },
                t.id,
              ),
            ),
          }),
          (0, z.jsx)(`datalist`, {
            id: `offer-clients`,
            children: [
              ...new Set(e.data.quotes.map((e) => e.customer).filter(Boolean)),
            ].map((e) => (0, z.jsx)(`option`, { value: e }, e)),
          }),
          (0, z.jsxs)(`div`, {
            className: `workbench-filters`,
            children: [
              (0, z.jsx)(Hy, {
                "aria-label": `Caută în lista de prețuri`,
                placeholder: `Caută produs, volum, filet, gramaj…`,
                value: i,
                onChange: (e) => a(e.target.value),
              }),
              !t &&
                (0, z.jsxs)(z.Fragment, {
                  children: [
                    (0, z.jsx)(ib, {
                      label: `Volume`,
                      values: o,
                      onChange: (e) => {
                        (s(e), d([]));
                      },
                      options: ie,
                    }),
                    (0, z.jsx)(ib, {
                      label: `Filete`,
                      values: c,
                      onChange: l,
                      options: ae,
                    }),
                    (0, z.jsx)(ib, {
                      label: `Gramaje`,
                      values: u,
                      onChange: d,
                      options: I,
                    }),
                    (0, z.jsxs)(H, {
                      size: `sm`,
                      variant: `outline`,
                      disabled: !re.length,
                      onClick: () =>
                        e.setBasket((t) => ({
                          ...t,
                          ...Object.fromEntries(
                            re.map((n) => [
                              n.id,
                              t[n.id] ?? e.ctx.quantity ?? 1e3,
                            ]),
                          ),
                        })),
                      children: [`Bifează rezultatele (`, re.length, `)`],
                    }),
                  ],
                }),
              (0, z.jsxs)(`label`, {
                children: [
                  (0, z.jsx)(`input`, {
                    type: `checkbox`,
                    checked: m,
                    onChange: (e) => h(e.target.checked),
                  }),
                  `Referințe cantitative`,
                ],
              }),
            ],
          }),
          (0, z.jsxs)(`div`, {
            className: `workbench-counts`,
            children: [
              (0, z.jsx)(`span`, {
                children: t
                  ? `${C.length} produse uzuale din familiile alese`
                  : `${w.length} variante compatibile · ${O.length} selectate`,
              }),
              t &&
                (0, z.jsx)(`small`, {
                  children: `Lista generală include automat produsele uzuale disponibile.`,
                }),
              !t &&
                (0, z.jsxs)(z.Fragment, {
                  children: [
                    (0, z.jsx)(H, {
                      size: `sm`,
                      variant: `ghost`,
                      onClick: () => e.setStep(e.step === 2 ? 1 : 2),
                      children:
                        e.step === 2 ? `Arată catalogul` : `Doar selecția`,
                    }),
                    (0, z.jsx)(H, {
                      size: `sm`,
                      variant: `ghost`,
                      onClick: () => e.setBasket({}),
                      children: `Golește selecția`,
                    }),
                  ],
                }),
            ],
          }),
          (0, z.jsxs)(Mh, {
            className: `flow-product-table`,
            children: [
              (0, z.jsx)(Nh, {
                children: (0, z.jsxs)(W, {
                  children: [
                    (0, z.jsx)(G, {}),
                    (0, z.jsx)(G, { children: `Produs / filet / gramaj` }),
                    (0, z.jsx)(G, { children: `Ambalare` }),
                    m && (0, z.jsx)(G, { children: `Referință de calcul` }),
                    !t &&
                      Object.keys(e.sources || {}).length > 0 &&
                      (0, z.jsx)(G, { children: `Anterior · fără TVA` }),
                    (0, z.jsxs)(G, {
                      className: `num`,
                      children: [
                        `Preț unitar`,
                        t && f.length > 1
                          ? (0, z.jsx)(tb, {
                              label: `Prețuri afișate pentru`,
                              value: e.ctx.segment,
                              onChange: (t) =>
                                e.setCtx((e) => ({ ...e, segment: t })),
                              options: f.map((e) => ({
                                value: e,
                                label: hh[e],
                              })),
                            })
                          : (0, z.jsx)(`small`, {
                              className: `cell-small`,
                              children: hh[e.ctx.segment],
                            }),
                      ],
                    }),
                  ],
                }),
              }),
              (0, z.jsx)(Ph, {
                children: D.map((n) => {
                  let r = n.id in E;
                  return (0, z.jsxs)(
                    W,
                    {
                      "data-selected": r,
                      children: [
                        (0, z.jsx)(K, {
                          children: (0, z.jsx)(`input`, {
                            type: `checkbox`,
                            "aria-label":
                              `Include ` +
                              n.name +
                              ` ` +
                              n.neck +
                              ` ` +
                              n.grams +
                              ` g`,
                            checked: r,
                            disabled:
                              t ||
                              (!r &&
                                (!n.price.ok || (!n.reviewed && !e.isAdmin))),
                            onChange: (t) =>
                              t.target.checked
                                ? e.setBasket((t) => ({
                                    ...t,
                                    [n.id]: e.ctx.quantity ?? 1e3,
                                  }))
                                : F(n.id),
                          }),
                        }),
                        (0, z.jsxs)(K, {
                          children: [
                            (0, z.jsx)(`b`, { children: n.name }),
                            n.family === `pet` &&
                              (0, z.jsx)(`span`, {
                                className:
                                  `pet-mode-badge ` +
                                  (Fy(n) ? `usual` : `special`),
                                children: Fy(n) ? `Uzual` : `Special`,
                              }),
                            (0, z.jsxs)(`small`, {
                              className: `cell-small`,
                              children: [
                                n.neck,
                                n.grams == null
                                  ? ``
                                  : ` · ` +
                                    U(n.grams, n.grams % 1 ? 2 : 0) +
                                    ` g`,
                              ],
                            }),
                            n.change === `updated` &&
                              (0, z.jsx)(`span`, {
                                className: `chip amber`,
                                children: `Preț actualizat`,
                              }),
                          ],
                        }),
                        (0, z.jsxs)(K, {
                          children: [
                            n.packagingOptions?.length
                              ? (0, z.jsx)(tb, {
                                  label:
                                    `Ambalare ` +
                                    n.name +
                                    ` ` +
                                    n.neck +
                                    ` ` +
                                    n.grams,
                                  value:
                                    e.packs[n.id] ??
                                    e.ctx.packaging ??
                                    n.packaging ??
                                    `bag`,
                                  onChange: (t) =>
                                    e.setPacks((e) => ({ ...e, [n.id]: t })),
                                  options: n.packagingOptions,
                                })
                              : n.packagingLabel || `Conform produsului`,
                            !t &&
                              n.unitOptions?.length > 1 &&
                              (0, z.jsx)(tb, {
                                label: `Unitatea listei ` + n.name,
                                value: n.unit,
                                onChange: (t) =>
                                  e.setUnits((e) => ({ ...e, [n.id]: t })),
                                options: n.unitOptions.map((e) => ({
                                  value: e,
                                  label: e,
                                })),
                              }),
                          ],
                        }),
                        m &&
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)($, {
                              label:
                                `Referință ` +
                                n.name +
                                ` ` +
                                n.neck +
                                ` ` +
                                n.grams,
                              unit: n.unit,
                              value: E[n.id] ?? e.ctx.quantity ?? 1e3,
                              disabled: !r,
                              onChange: (t) =>
                                e.setBasket((e) => ({ ...e, [n.id]: t ?? 0 })),
                            }),
                          }),
                        !t &&
                          Object.keys(e.sources || {}).length > 0 &&
                          (0, z.jsx)(K, { children: L(n) }),
                        (0, z.jsx)(K, {
                          className: `num`,
                          children: n.price.ok
                            ? (0, z.jsxs)(z.Fragment, {
                                children: [
                                  (0, z.jsx)(`b`, {
                                    className: `price`,
                                    children: _h(
                                      n.price.display,
                                      e.ctx.segment === `retail`
                                        ? 2
                                        : (n.priceDecimals ?? 4),
                                    ),
                                  }),
                                  (0, z.jsxs)(`small`, {
                                    className: `cell-small`,
                                    children: [
                                      `/ `,
                                      n.unit,
                                      ` · `,
                                      e.ctx.segment === `retail`
                                        ? `TVA inclus`
                                        : `fără TVA`,
                                    ],
                                  }),
                                ],
                              })
                            : (0, z.jsx)(`span`, {
                                className: `unavailable`,
                                children: n.price.error?.includes(`Recalculare`)
                                  ? `Se recalculează…`
                                  : `Indisponibil`,
                              }),
                        }),
                      ],
                    },
                    n.id,
                  );
                }),
              }),
            ],
          }),
          !D.length &&
            (0, z.jsx)(`p`, {
              className: `panel-pad muted`,
              children: `Nu există produse pentru selecția curentă. Alege familiile sau modifică filtrele.`,
            }),
          (te || e.dirty || k || O.length > 500 || !ee.length) &&
            (0, z.jsx)(`p`, {
              className: `workbench-warning`,
              children: ee.length
                ? e.dirty
                  ? `Salvează politica înainte de ofertare.`
                  : k
                    ? `Confirmă folosirea ediției istorice.`
                    : O.length > 500
                      ? `Selectează cel mult 500 de produse.`
                      : `Verifică produsele indisponibile și cantitățile de referință.`
                : `Bifează cel puțin o categorie de client.`,
            }),
          (0, z.jsxs)(`div`, {
            className: `flow-actions`,
            children: [
              (0, z.jsx)(`b`, { children: M }),
              (0, z.jsxs)(`small`, {
                children: [
                  `Prețuri unitare · valabilă până la `,
                  e.validUntil,
                  ` · comenzi separate`,
                ],
              }),
              (0, z.jsxs)(H, {
                variant: `outline`,
                disabled: !A,
                onClick: () => e.preview(ee, E),
                children: [(0, z.jsx)(ze, { size: 15 }), `Previzualizare`],
              }),
              (0, z.jsxs)(H, {
                disabled: !j,
                onClick: () => e.save(ee, E),
                children: [
                  (0, z.jsx)(st, { size: 15 }),
                  e.busy
                    ? `Se pregătesc listele…`
                    : ee.length > 1
                      ? `Generează ` + ee.length + ` liste`
                      : `Generează lista`,
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
var ob = (e) => new Date(e).toLocaleString(`ro-RO`),
  sb = [
    [`editions`, `Ediții și revizii`],
    [`offers`, `Oferte emise`],
    [`products`, `Produse`],
    [`preforms`, `Preforme`],
    [`suppliers`, `Furnizori`],
    [`machines`, `Utilaje`],
  ];
function cb({ dirty: e, onImported: t }) {
  let [n, r] = (0, _.useState)(!1),
    [i, a] = (0, _.useState)(null),
    [o, s] = (0, _.useState)(!1),
    [c, l] = (0, _.useState)(``),
    [u, d] = (0, _.useState)(``),
    [f, p] = (0, _.useState)([]),
    [m, h] = (0, _.useState)(!1),
    g = async () => p((await bh(`transfer/backups`)).backups);
  (0, _.useEffect)(() => {
    g().catch((e) => d(e.message));
  }, []);
  async function v(e) {
    (r(!0), d(``));
    try {
      await e();
    } catch (e) {
      d(e.message);
    } finally {
      r(!1);
    }
  }
  async function y(e, t) {
    await v(async () => {
      let n = await fetch(`/api/` + e, { cache: `no-store` });
      if (!n.ok) {
        let e = await n.json();
        throw Error(e.error || `Exportul nu a reușit.`);
      }
      let r = await n.blob(),
        i = URL.createObjectURL(r),
        a = document.createElement(`a`);
      ((a.href = i),
        (a.download = t),
        a.click(),
        setTimeout(() => URL.revokeObjectURL(i), 6e4),
        F.success(`Fișierul de export este pregătit pentru salvare.`));
    });
  }
  async function b(e) {
    (a(null),
      s(!1),
      h(!1),
      l(e.name),
      await v(async () => {
        if (e.size > 52428800)
          throw Error(`Fișierul depășește limita de 50 MB.`);
        let t;
        try {
          t = JSON.parse(await e.text());
        } catch {
          throw Error(`Selectează fișierul .electric.json generat la export.`);
        }
        a(await bh(`transfer/preview`, { file: t }));
      }));
  }
  return (0, z.jsxs)(`div`, {
    className: `transfer-page`,
    children: [
      (0, z.jsxs)(`div`, {
        className: `transfer-intro`,
        children: [
          (0, z.jsx)(Le, { size: 26 }),
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsx)(`h2`, { children: `Munca ta merge cu tine.` }),
              (0, z.jsx)(`p`, {
                children: `Salvezi un fișier cu toate datele comerciale. Îl imporți după actualizare, pe alt calculator sau, ulterior, în platforma online.`,
              }),
            ],
          }),
        ],
      }),
      e &&
        (0, z.jsx)(`p`, {
          className: `error-banner`,
          role: `alert`,
          children: `Ai modificări nesalvate. Apasă „Salvează modificările” înainte de export sau import.`,
        }),
      (0, z.jsxs)(`div`, {
        className: `transfer-grid`,
        children: [
          (0, z.jsxs)(`section`, {
            className: `panel panel-pad`,
            children: [
              (0, z.jsxs)(`h3`, {
                children: [(0, z.jsx)(Re, { size: 18 }), `1. Exportă datele`],
              }),
              (0, z.jsx)(`p`, {
                children: `Toate edițiile, inclusiv revizia în lucru, produsele, furnizorii, tarifele, transporturile, ambalările, utilajele, formulele, politicile și ofertele salvate.`,
              }),
              (0, z.jsxs)(H, {
                disabled: n || e,
                onClick: () =>
                  y(
                    `transfer/export`,
                    `ELECTRIC-date-` +
                      new Date().toISOString().replace(/[:.]/g, `-`) +
                      `.electric.json`,
                  ),
                children: [
                  (0, z.jsx)(Re, { size: 16 }),
                  `Exportă toate datele`,
                ],
              }),
              (0, z.jsx)(`small`, {
                children: `Fișier .electric.json · se salvează unde alegi tu.`,
              }),
            ],
          }),
          (0, z.jsxs)(`section`, {
            className: `panel panel-pad`,
            children: [
              (0, z.jsxs)(`h3`, {
                children: [
                  (0, z.jsx)(vt, { size: 18 }),
                  `2. Importă și verifică`,
                ],
              }),
              (0, z.jsx)(`p`, {
                children: `Alegi exportul, verifici conținutul și confirmi importul. Aplicația păstrează o copie automată a datelor pe care le înlocuiești.`,
              }),
              (0, z.jsx)(`label`, {
                className: `transfer-file-label`,
                htmlFor: `transfer-file`,
                children: `Fișier de import`,
              }),
              (0, z.jsx)(Hy, {
                id: `transfer-file`,
                type: `file`,
                accept: `.json,.electric.json,application/json`,
                disabled: n || e,
                onChange: (e) => {
                  let t = e.target.files?.[0];
                  (t && b(t), (e.target.value = ``));
                },
              }),
              (0, z.jsx)(`small`, {
                children: `Maximum 50 MB. Selectarea fișierului nu modifică datele.`,
              }),
            ],
          }),
        ],
      }),
      (0, z.jsx)(`p`, {
        className: `subtle-note`,
        children: `Contul cu care ești conectat și parolele existente se păstrează. Parolele și cheile API nu sunt incluse în export; pe o instalare nouă reconectezi serviciile AI și e-mail. Fișierul conține costurile și informațiile comerciale ale companiei.`,
      }),
      n &&
        (0, z.jsxs)(`p`, {
          role: `status`,
          className: `transfer-progress`,
          children: [
            (0, z.jsx)(Ke, { className: `spin`, size: 18 }),
            `Se verifică și se transferă datele…`,
          ],
        }),
      u &&
        (0, z.jsx)(`p`, {
          className: `error-banner`,
          role: `alert`,
          children: u,
        }),
      m &&
        (0, z.jsxs)(`div`, {
          className: `transfer-success`,
          role: `status`,
          children: [
            (0, z.jsx)(Ne, { size: 22 }),
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`b`, {
                  children: `Import finalizat. Datele sunt salvate.`,
                }),
                (0, z.jsx)(`p`, {
                  children: `Consultă revizia în lucru și verifică valorile dorite. Ofertele emise își păstrează prețurile de la emitere.`,
                }),
              ],
            }),
          ],
        }),
      i &&
        (0, z.jsxs)(`section`, {
          className: `panel`,
          children: [
            (0, z.jsx)(`div`, {
              className: `panel-title`,
              children: (0, z.jsxs)(`div`, {
                children: [
                  (0, z.jsx)(`h2`, { children: `Verifică înainte de import` }),
                  (0, z.jsxs)(`p`, {
                    children: [
                      c,
                      ` · versiunea `,
                      i.source.appVersion,
                      ` · `,
                      ob(i.source.createdAt),
                    ],
                  }),
                ],
              }),
            }),
            (0, z.jsxs)(Mh, {
              className: `stable-table`,
              children: [
                (0, z.jsx)(Nh, {
                  children: (0, z.jsxs)(W, {
                    children: [
                      (0, z.jsx)(G, { children: `Conținut` }),
                      (0, z.jsx)(G, { children: `Acum în aplicație` }),
                      (0, z.jsx)(G, { children: `Din fișier` }),
                    ],
                  }),
                }),
                (0, z.jsxs)(Ph, {
                  children: [
                    sb.map(([e, t]) =>
                      (0, z.jsxs)(
                        W,
                        {
                          children: [
                            (0, z.jsx)(K, { children: t }),
                            (0, z.jsx)(K, { children: i.current[e] }),
                            (0, z.jsx)(K, {
                              children: (0, z.jsx)(`b`, {
                                children: i.source[e],
                              }),
                            }),
                          ],
                        },
                        e,
                      ),
                    ),
                    (0, z.jsxs)(W, {
                      children: [
                        (0, z.jsx)(K, { children: `Ediția de lucru` }),
                        (0, z.jsx)(K, { children: i.current.workingName }),
                        (0, z.jsx)(K, { children: i.source.workingName }),
                      ],
                    }),
                    (0, z.jsxs)(W, {
                      children: [
                        (0, z.jsx)(K, {
                          children: `Politica activă pentru agenți`,
                        }),
                        (0, z.jsx)(K, { children: i.current.activeName }),
                        (0, z.jsx)(K, { children: i.source.activeName }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            (0, z.jsxs)(`div`, {
              className: `panel-pad`,
              children: [
                (0, z.jsx)(`p`, {
                  className: `subtle-note`,
                  children: `Numărul produselor, preformelor, furnizorilor și utilajelor se referă la ediția de lucru. Toate edițiile sunt incluse.`,
                }),
                (0, z.jsx)(`ul`, {
                  className: `transfer-notes`,
                  children: i.warnings.map((e) =>
                    (0, z.jsx)(`li`, { children: e }, e),
                  ),
                }),
                (0, z.jsxs)(`label`, {
                  className: `transfer-confirm`,
                  children: [
                    (0, z.jsx)(jh, {
                      checked: o,
                      disabled: n || e,
                      onCheckedChange: (e) => s(e === !0),
                    }),
                    `Am verificat fișierul și doresc înlocuirea datelor comerciale cu cele din el.`,
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  className: `row-actions`,
                  children: [
                    (0, z.jsxs)(H, {
                      disabled: n || e || !o,
                      onClick: () =>
                        v(async () => {
                          (await bh(`transfer/apply`, {
                            id: i.id,
                            confirm: !0,
                          }),
                            a(null),
                            s(!1),
                            h(!0),
                            await t(),
                            await g(),
                            F.success(
                              `Date importate. Copia anterioară este disponibilă mai jos.`,
                            ));
                        }),
                      children: [
                        (0, z.jsx)(vt, { size: 16 }),
                        `Importă datele verificate`,
                      ],
                    }),
                    (0, z.jsx)(H, {
                      variant: `ghost`,
                      disabled: n,
                      onClick: () => {
                        (a(null), s(!1));
                      },
                      children: `Renunță`,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      (0, z.jsxs)(`section`, {
        className: `panel`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `panel-title`,
            children: [
              (0, z.jsxs)(`div`, {
                children: [
                  (0, z.jsx)(`h2`, { children: `Copii înainte de import` }),
                  (0, z.jsx)(`p`, {
                    children: `Poți descărca o copie sau o poți verifica pentru revenire.`,
                  }),
                ],
              }),
              (0, z.jsx)(`span`, { className: `chip`, children: f.length }),
            ],
          }),
          f.length
            ? (0, z.jsxs)(Mh, {
                children: [
                  (0, z.jsx)(Nh, {
                    children: (0, z.jsxs)(W, {
                      children: [
                        (0, z.jsx)(G, { children: `Creată la` }),
                        (0, z.jsx)(G, { children: `Ediții / oferte` }),
                        (0, z.jsx)(G, {}),
                      ],
                    }),
                  }),
                  (0, z.jsx)(Ph, {
                    children: f.map((t) =>
                      (0, z.jsxs)(
                        W,
                        {
                          children: [
                            (0, z.jsx)(K, { children: ob(t.created_at) }),
                            (0, z.jsxs)(K, {
                              children: [
                                t.summary.editions,
                                ` ediții · `,
                                t.summary.offers,
                                ` oferte`,
                              ],
                            }),
                            (0, z.jsx)(K, {
                              children: (0, z.jsxs)(`div`, {
                                className: `row-actions`,
                                children: [
                                  (0, z.jsxs)(H, {
                                    size: `sm`,
                                    variant: `outline`,
                                    disabled: n,
                                    onClick: () =>
                                      y(
                                        `transfer/backup?id=` + t.id,
                                        `ELECTRIC-copie-` +
                                          t.created_at.replace(/[:.]/g, `-`) +
                                          `.electric.json`,
                                      ),
                                    children: [
                                      (0, z.jsx)(Re, { size: 14 }),
                                      `Descarcă`,
                                    ],
                                  }),
                                  (0, z.jsxs)(H, {
                                    size: `sm`,
                                    variant: `outline`,
                                    disabled: n || e,
                                    onClick: () =>
                                      v(async () => {
                                        (a(null),
                                          s(!1),
                                          h(!1),
                                          l(
                                            `Copie automată · ` +
                                              ob(t.created_at),
                                          ),
                                          a(
                                            await bh(`transfer/preview`, {
                                              backupId: t.id,
                                            }),
                                          ));
                                      }),
                                    children: [
                                      `Verifică pentru restaurare`,
                                      (0, z.jsx)(Ee, { size: 14 }),
                                    ],
                                  }),
                                ],
                              }),
                            }),
                          ],
                        },
                        t.id,
                      ),
                    ),
                  }),
                ],
              })
            : (0, z.jsx)(`p`, {
                className: `panel-pad muted`,
                children: `La primul import, copia datelor existente apare automat aici.`,
              }),
        ],
      }),
    ],
  });
}
function lb() {
  let [e, t] = (0, _.useState)(!1),
    [n, r] = (0, _.useState)(!1),
    [i, a] = (0, _.useState)(``);
  return (
    (0, _.useEffect)(() => {
      t(!!window.electricDesktop);
    }, []),
    e
      ? (0, z.jsxs)(z.Fragment, {
          children: [
            (0, z.jsx)(H, {
              type: `button`,
              variant: `ghost`,
              className: `w-full mt-2`,
              disabled: n,
              onClick: async () => {
                (r(!0), a(``));
                try {
                  await window.electricDesktop.openRecovery();
                } catch {
                  a(
                    `Deschide meniul Aplicație → Recuperează parola administratorului.`,
                  );
                } finally {
                  r(!1);
                }
              },
              children: `Am uitat parola`,
            }),
            i &&
              (0, z.jsx)(`p`, {
                className: `error-banner`,
                role: `alert`,
                children: i,
              }),
          ],
        })
      : null
  );
}
async function mb(e, t = `/pdf.worker.min.mjs`) {
  if (e.size > 15 * 1024 * 1024)
    throw Error(`Fișierul poate avea maximum 15 MB.`);
  let n = e.name.split(`.`).pop()?.toLowerCase();
  if ([`xlsx`, `xls`, `csv`].includes(n || ``)) {
    let t = await import('./vendor/xlsx.mjs'),
      n = t.read(await e.arrayBuffer(), {
        type: `array`,
        cellFormula: !1,
        cellHTML: !1,
        cellStyles: !1,
        sheetRows: 1002,
      }),
      r = n.SheetNames.map((e) => ({
        name: e,
        rows: t.utils
          .sheet_to_json(n.Sheets[e], {
            header: 1,
            defval: ``,
            raw: !0,
            blankrows: !1,
          })
          .map((e) => e.slice(0, 60).map((e) => String(e).slice(0, 2e3))),
      }));
    if (!r.some((e) => e.rows.length))
      throw Error(`Fișierul nu conține celule citibile.`);
    return {
      sheets: r,
      text: ``,
      warning: `Alege foaia și coloanele. Sunt citite cel mult 1.002 rânduri și 60 de coloane / foaie; poți importa maximum 100 de poziții odată.`,
    };
  }
  if (n === `pdf`) {
    let n = await import('pdfjs-dist');
    n.GlobalWorkerOptions.workerSrc = t;
    let r = n.getDocument({
        data: await e.arrayBuffer(),
        isEvalSupported: !1,
        useSystemFonts: !0,
      }),
      i;
    try {
      if (((i = await r.promise), i.numPages > 60))
        throw Error(`PDF-ul poate avea maximum 60 de pagini.`);
      let e = [];
      for (let t = 1; t <= i.numPages; t++) {
        let n = await i.getPage(t),
          r = await n.getTextContent(),
          a = null,
          o = ``,
          s = [];
        for (let e of r.items) {
          if (!(`str` in e)) continue;
          let t = e.transform[5];
          (a !== null && Math.abs(t - a) > 3 && o && (s.push(o), (o = ``)),
            (o += (o ? `	` : ``) + e.str),
            (a = t),
            e.hasEOL && (s.push(o), (o = ``), (a = null)));
        }
        (o && s.push(o),
          e.push(
            s.join(`
`),
          ),
          n.cleanup());
      }
      let t = e.join(`

`);
      if (t.trim().length < 15)
        throw Error(
          `PDF-ul nu conține text lizibil. Pentru un document scanat folosește o versiune cu text recunoscut (OCR), Excel sau introdu manual pozițiile.`,
        );
      if (t.length > 6e4)
        throw Error(
          `Textul depășește limita de 60.000 de caractere. Împarte documentul.`,
        );
      return {
        sheets: [],
        text: t,
        warning: `Verifică textul extras: coloanele PDF pot necesita corectare. Fără AI conectat, separă câte un produs pe rând și completează câmpurile la verificare.`,
      };
    } finally {
      await r.destroy();
    }
  }
  throw Error(`Alege un fișier Excel (.xlsx / .xls), CSV sau PDF.`);
}
function hb(e, t, n) {
  if (n.description < 0) throw Error(`Alege coloana cu denumirea produselor.`);
  let r = e.slice(t + 1).filter((e) => e[n.description]?.trim());
  if (r.length > 100)
    throw Error(`Sunt peste 100 de poziții. Împarte lista înainte de import.`);
  return r.map((e) => {
    let t = (t) => (t >= 0 && e[t]) || ``;
    return {
      description: t(n.description),
      quantity: Oy(t(n.quantity)),
      unit: Dy(t(n.unit)),
      oldPrice: Oy(t(n.oldPrice)),
      oldUnit: Dy(t(n.oldUnit)),
      oldCurrency: /^(eur|euro|€)$/i.test(t(n.currency).trim())
        ? `EUR`
        : /^(ron|lei|leu)$/i.test(t(n.currency).trim())
          ? `RON`
          : null,
      oldVatMode: /^(net|fara tva|fără tva)$/i.test(t(n.vat).trim())
        ? `net`
        : /^(gross|cu tva)$/i.test(t(n.vat).trim())
          ? `gross`
          : null,
      oldVatRate: null,
    };
  });
}
function gb() {
  if (typeof crypto.randomUUID == `function`) return crypto.randomUUID();
  let e = crypto.getRandomValues(new Uint8Array(16));
  ((e[6] = (e[6] & 15) | 64), (e[8] = (e[8] & 63) | 128));
  let t = Array.from(e, (e) => e.toString(16).padStart(2, `0`)).join(``);
  return `${t.slice(0, 8)}-${t.slice(8, 12)}-${t.slice(12, 16)}-${t.slice(16, 20)}-${t.slice(20)}`;
}
var _b = by.map((e) => ({ value: e, label: e })),
  vb = (e = ``) => ({
    key: gb(),
    description: e,
    id: ``,
    quantity: null,
    unit: ``,
    packaging: ``,
    oldPrice: null,
    oldCurrency: ``,
    oldUnit: ``,
    oldVatMode: ``,
    oldVatRate: null,
    sourceUnitsPerOfferUnit: null,
    confirmed: !1,
  });
function yb({ data: e, historicalEdition: t, onStage: n }) {
  let [r, i] = (0, _.useState)(!1),
    [a, o] = (0, _.useState)(`text`),
    [s, c] = (0, _.useState)(``),
    [l, u] = (0, _.useState)([]),
    [d, f] = (0, _.useState)([]),
    [p, m] = (0, _.useState)(1),
    [h, g] = (0, _.useState)(!1),
    [v, y] = (0, _.useState)(``),
    [b, x] = (0, _.useState)(!1),
    [S, C] = (0, _.useState)(!1),
    [w, T] = (0, _.useState)(null),
    [E, D] = (0, _.useState)(!1),
    [O, ee] = (0, _.useState)({
      county: ``,
      segment: ``,
      delivery: ``,
      locality: ``,
    }),
    [te, k] = (0, _.useState)(null),
    [A, j] = (0, _.useState)(`0`),
    [M, N] = (0, _.useState)(0),
    [P, F] = (0, _.useState)(``),
    [ne, re] = (0, _.useState)({
      description: 0,
      quantity: -1,
      unit: -1,
      oldPrice: -1,
      oldUnit: -1,
      currency: -1,
      vat: -1,
    }),
    ie = e.products
      .filter((e) => e.reviewed && (r || Fy(e)))
      .map((e) => ({
        ...e,
        name:
          e.name +
          (e.family === `pet`
            ? ` · ` + e.neck + ` · ` + U(e.grams || 0, 2) + ` g`
            : ``),
      })),
    ae = e.edition?.status === `published`;
  (0, _.useEffect)(() => {
    bh(`sales/settings`)
      .then((e) => {
        (x(e.configured), C(e.configured));
      })
      .catch(() => {});
  }, []);
  let I = () => {
    (T(null), y(``));
  };
  function L(e, t) {
    (I(),
      u((n) =>
        n.map((n) =>
          n.key === e
            ? { ...n, ...t, confirmed: `confirmed` in t ? t.confirmed : !1 }
            : n,
        ),
      ));
  }
  function oe(e, t) {
    (I(),
      D(!1),
      ee((n) => ({
        ...n,
        [e]: t,
        ...(e === `county` ? { locality: `` } : {}),
      })));
  }
  async function se(e) {
    (g(!0), y(``));
    try {
      await e();
    } catch (e) {
      y(e.message);
    } finally {
      g(!1);
    }
  }
  function ce(e) {
    (u(
      e.map((e) => {
        let t = ky(e.description, ie);
        return {
          ...vb(e.description),
          ...Object.fromEntries(Object.entries(e).filter(([, e]) => e != null)),
          id: t.length === 1 ? t[0].id : ``,
          confirmed: !1,
        };
      }),
    ),
      I(),
      m(2));
  }
  async function le() {
    await se(async () => {
      let t = await bh(`sales/interpret`, {
        editionId: e.edition.id,
        text: s,
        useAI: S,
      });
      (ce(t.rows),
        f(t.questions),
        ee((e) => ({
          ...e,
          ...Object.fromEntries(
            [`county`, `segment`, `delivery`, `locality`]
              .filter((e) => t[e])
              .map((e) => [e, t[e]]),
          ),
        })),
        D(!1));
    });
  }
  async function ue(e) {
    await se(async () => {
      let t = await mb(e);
      (k(t),
        F(e.name),
        j(`0`),
        N(0),
        re({
          description: 0,
          quantity: -1,
          unit: -1,
          oldPrice: -1,
          oldUnit: -1,
          currency: -1,
          vat: -1,
        }),
        t.text && c(t.text));
    });
  }
  let de =
    l.length > 0 &&
    l.every((e) => e.id && e.quantity && e.unit && e.confirmed) &&
    E &&
    O.county &&
    O.segment &&
    O.delivery;
  async function fe() {
    await se(async () => {
      (T(
        await bh(`sales/review`, {
          editionId: e.edition.id,
          historicalEdition: t,
          context: O,
          rows: l.map((e) => ({
            ...e,
            sourceName: e.description,
            packaging: e.packaging || void 0,
            oldCurrency: e.oldCurrency || null,
            oldUnit: e.oldUnit || null,
            oldVatMode: e.oldVatMode || null,
          })),
        }),
      ),
        m(3));
    });
  }
  let pe = w?.rows.length === l.length && w.rows.every((e) => e.ok);
  function me() {
    let t = (e) =>
        `"` +
        String(e ?? ``)
          .replace(/^[\s]*[=+@-]/, `'$&`)
          .replaceAll(`"`, `""`) +
        `"`,
      n = [
        [`Ediție`, e.edition.name],
        [`Curs EUR/RON`, e.fx],
        [
          `Produs sursă`,
          `Produs ELECTRIC`,
          `Cantitate`,
          `UM ofertă`,
          `Preț vechi net lei/UM`,
          `Preț ELECTRIC net lei/UM`,
          `Diferență lei/UM`,
          `Observații`,
        ],
        ...w.rows.map((e) => {
          let t = l.find((t) => t.key === e.key);
          return [
            t.description,
            e.product?.name,
            t.quantity,
            t.unit,
            e.comparison?.oldNet,
            e.product?.price.net,
            e.comparison?.difference,
            e.error || e.comparison?.issue || ``,
          ];
        }),
      ].map((e) => e.map(t).join(`;`)).join(`\r
`),
      r = URL.createObjectURL(
        new Blob([`﻿` + n], { type: `text/csv;charset=utf-8` }),
      ),
      i = document.createElement(`a`);
    ((i.href = r),
      (i.download = `ELECTRIC-comparatie-preturi.csv`),
      i.click(),
      URL.revokeObjectURL(r));
  }
  return ae
    ? (0, z.jsxs)(`div`, {
        className: `sales-wizard`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `pet-offering-mode`,
            children: [
              (0, z.jsx)($y, {
                checked: r,
                onChange: (e) => {
                  (i(e), u([]), m(1), I());
                },
                children: `Proiecte speciale · include gramajele suplimentare`,
              }),
              (0, z.jsx)(`small`, {
                children: `Implicit, asistentul propune gramajele uzuale. Schimbarea modului începe o selecție nouă.`,
              }),
            ],
          }),
          (0, z.jsx)(`div`, {
            className: `wizard-progress`,
            children: [
              `Descrie sau importă`,
              `Verifică cererea`,
              `Prețuri și comparație`,
            ].map((e, t) =>
              (0, z.jsxs)(
                `button`,
                {
                  disabled: t === 2 && !w,
                  className: p === t + 1 ? `active` : ``,
                  onClick: () => m(t + 1),
                  children: [(0, z.jsx)(`span`, { children: t + 1 }), e],
                },
                e,
              ),
            ),
          }),
          v &&
            (0, z.jsx)(`div`, {
              className: `error-banner`,
              role: `alert`,
              children: v,
            }),
          p === 1 &&
            (0, z.jsxs)(`section`, {
              className: `panel panel-pad`,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `panel-title`,
                  children: [
                    (0, z.jsxs)(`div`, {
                      children: [
                        (0, z.jsx)(`h2`, { children: `Cu ce ofertă te ajut?` }),
                        (0, z.jsx)(`p`, {
                          children: `Scrie cererea clientului, încarcă lista lui sau adaugă manual produsele.`,
                        }),
                      ],
                    }),
                    (0, z.jsx)(mt, {}),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  className: `wizard-mode`,
                  children: [
                    (0, z.jsx)(H, {
                      variant: a === `text` ? `default` : `outline`,
                      onClick: () => o(`text`),
                      children: `Scrie cererea`,
                    }),
                    (0, z.jsxs)(H, {
                      variant: a === `file` ? `default` : `outline`,
                      onClick: () => o(`file`),
                      children: [(0, z.jsx)(vt, { size: 16 }), `Excel / PDF`],
                    }),
                    (0, z.jsxs)(H, {
                      variant: `ghost`,
                      onClick: () => {
                        (ce([{ description: `` }]), f([]));
                      },
                      children: [
                        (0, z.jsx)(rt, { size: 16 }),
                        `Selecție manuală`,
                      ],
                    }),
                  ],
                }),
                a === `file` &&
                  (0, z.jsxs)(`div`, {
                    className: `import-zone`,
                    children: [
                      (0, z.jsx)(Q, {
                        label: `Lista clientului sau oferta furnizorului actual`,
                        children: (0, z.jsx)(Hy, {
                          type: `file`,
                          accept: `.xlsx,.xls,.csv,.pdf`,
                          disabled: h,
                          onChange: (e) => {
                            let t = e.target.files?.[0];
                            (t && ue(t), (e.target.value = ``));
                          },
                        }),
                      }),
                      (0, z.jsx)(`small`, {
                        children: `Maximum 15 MB · fișierul este citit local. AI primește textul numai la apăsarea „Interpretează cu AI”.`,
                      }),
                      P && (0, z.jsx)(`b`, { children: P }),
                      te && (0, z.jsx)(`p`, { children: te.warning }),
                    ],
                  }),
                a === `file` && te?.sheets.length
                  ? (0, z.jsxs)(z.Fragment, {
                      children: [
                        (0, z.jsxs)(`div`, {
                          className: `form-grid`,
                          children: [
                            (0, z.jsx)(Q, {
                              label: `Foaia Excel`,
                              children: (0, z.jsx)(Z, {
                                label: `Foaia Excel`,
                                value: A,
                                onChange: (e) => {
                                  (j(e), N(0));
                                },
                                options: te.sheets.map((e, t) => ({
                                  value: String(t),
                                  label: e.name,
                                })),
                              }),
                            }),
                            (0, z.jsx)(Q, {
                              label: `Rândul cu titlurile coloanelor`,
                              children: (0, z.jsx)(Hy, {
                                type: `number`,
                                min: 1,
                                max: te.sheets[Number(A)].rows.length,
                                value: M + 1,
                                onChange: (e) =>
                                  N(Math.max(0, Number(e.target.value) - 1)),
                              }),
                            }),
                          ],
                        }),
                        (0, z.jsx)(`div`, {
                          className: `import-columns`,
                          children: Object.entries({
                            description: `Produs / denumire`,
                            quantity: `Cantitate cerută`,
                            unit: `UM cantitate`,
                            oldPrice: `Preț vechi unitar`,
                            oldUnit: `UM preț vechi`,
                            currency: `Moneda prețului`,
                            vat: `Cu / fără TVA`,
                          }).map(([e, t]) =>
                            (0, z.jsx)(
                              Q,
                              {
                                label: t,
                                children: (0, z.jsx)(Z, {
                                  label: t,
                                  value: String(ne[e]),
                                  onChange: (t) =>
                                    re((n) => ({ ...n, [e]: Number(t) })),
                                  options: [
                                    { value: `-1`, label: `Necompletat` },
                                    ...(te.sheets[Number(A)].rows[M] || []).map(
                                      (e, t) => ({
                                        value: String(t),
                                        label: `${t + 1}. ${e || `Coloană fără titlu`}`,
                                      }),
                                    ),
                                  ],
                                }),
                              },
                              e,
                            ),
                          ),
                        }),
                        (0, z.jsx)(`div`, {
                          className: `import-preview`,
                          children: (0, z.jsx)(Mh, {
                            children: (0, z.jsx)(Ph, {
                              children: te.sheets[Number(A)].rows
                                .slice(M, M + 5)
                                .map((e, t) =>
                                  (0, z.jsx)(
                                    W,
                                    {
                                      children: e.map((e, t) =>
                                        (0, z.jsx)(K, { children: e }, t),
                                      ),
                                    },
                                    t,
                                  ),
                                ),
                            }),
                          }),
                        }),
                        (0, z.jsxs)(H, {
                          disabled: h,
                          onClick: () =>
                            void se(async () => {
                              (ce(hb(te.sheets[Number(A)].rows, M, ne)),
                                f([
                                  `Confirmă moneda și baza TVA pentru fiecare preț vechi. Nu folosi totalul poziției în coloana de preț unitar.`,
                                ]));
                            }),
                          children: [
                            `Preia coloanele și verifică`,
                            (0, z.jsx)(Ee, { size: 16 }),
                          ],
                        }),
                      ],
                    })
                  : (0, z.jsxs)(z.Fragment, {
                      children: [
                        (0, z.jsx)(Q, {
                          label:
                            a === `file`
                              ? `Text extras din PDF · poți corecta înainte de interpretare`
                              : `Cererea clientului`,
                          children: (0, z.jsx)(nb, {
                            className: `request-text`,
                            value: s,
                            maxLength: 6e4,
                            onChange: (e) => c(e.target.value),
                            placeholder: `Ex.: Vreau 2.000 bucăți de borcane PET de 1 L pentru un producător mic din Vrancea, livrare cu camion.
Pentru mai multe produse poți scrie câte unul pe rând.`,
                          }),
                        }),
                        (0, z.jsxs)(`div`, {
                          className: `wizard-actions`,
                          children: [
                            (0, z.jsxs)($y, {
                              disabled: !b,
                              checked: S,
                              onChange: C,
                              children: [
                                `Interpretare cu AI `,
                                b
                                  ? `conectat`
                                  : `· necesită conectarea OpenAI de către administrator`,
                              ],
                            }),
                            (0, z.jsxs)(H, {
                              disabled: h || s.trim().length < 3,
                              onClick: le,
                              children: [
                                h
                                  ? (0, z.jsx)(Ke, { className: `spin` })
                                  : (0, z.jsx)(mt, { size: 17 }),
                                ` `,
                                S
                                  ? `Interpretează cu AI`
                                  : `Interpretează local`,
                              ],
                            }),
                          ],
                        }),
                        (0, z.jsx)(`p`, {
                          className: `help-text`,
                          children: `Nicio ofertă nu este emisă automat. Vei verifica datele și prețurile înainte de generare.`,
                        }),
                      ],
                    }),
              ],
            }),
          p === 2 &&
            (0, z.jsxs)(z.Fragment, {
              children: [
                (0, z.jsxs)(`section`, {
                  className: `panel panel-pad`,
                  children: [
                    (0, z.jsx)(`h2`, { children: `Condițiile cererii` }),
                    d.length > 0 &&
                      (0, z.jsx)(`div`, {
                        className: `wizard-questions`,
                        children: d.map((e, t) =>
                          (0, z.jsx)(`p`, { children: e }, t),
                        ),
                      }),
                    (0, z.jsxs)(`div`, {
                      className: `wizard-context`,
                      children: [
                        (0, z.jsx)(Q, {
                          label: `Județ`,
                          children: (0, z.jsx)(Z, {
                            label: `Județ`,
                            value: O.county || `none`,
                            onChange: (e) =>
                              oe(`county`, e === `none` ? `` : e),
                            options: [
                              { value: `none`, label: `În ce județ?` },
                              ...e.counties.map((e) => ({
                                value: e.id,
                                label: e.name,
                              })),
                            ],
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Tip de client`,
                          children: (0, z.jsx)(Z, {
                            label: `Tip de client`,
                            value: O.segment || `none`,
                            onChange: (e) =>
                              oe(`segment`, e === `none` ? `` : e),
                            options: [
                              {
                                value: `none`,
                                label: `Cum încadrăm clientul?`,
                              },
                              ...Object.entries(hh).map(([e, t]) => ({
                                value: e,
                                label: t,
                              })),
                            ],
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Transport negociat`,
                          children: (0, z.jsx)(Z, {
                            label: `Transport negociat`,
                            value: O.delivery || `none`,
                            onChange: (e) =>
                              oe(`delivery`, e === `none` ? `` : e),
                            options: [
                              { value: `none`, label: `Alege transportul` },
                              { value: `exw`, label: `Ridicare de la fabrică` },
                              { value: `truck`, label: `Camion · inclus` },
                              { value: `tir`, label: `TIR · inclus` },
                              { value: `pallex`, label: `Pallex · inclus` },
                            ],
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Localitate pentru calcul transport`,
                          children: (0, z.jsx)(Z, {
                            label: `Localitate pentru calcul transport`,
                            value: O.locality || `county`,
                            onChange: (e) =>
                              oe(`locality`, e === `county` ? `` : e),
                            options: [
                              {
                                value: `county`,
                                label: `Distanța stabilită pentru județ`,
                              },
                              ...e.localities
                                .filter((e) => e.countyId === O.county)
                                .map((e) => ({ value: e.id, label: e.name })),
                            ],
                          }),
                        }),
                      ],
                    }),
                    (0, z.jsx)($y, {
                      checked: E,
                      onChange: (e) => {
                        (I(), D(e));
                      },
                      children: `Confirm încadrarea clientului și condițiile de livrare`,
                    }),
                    (0, z.jsx)(`p`, {
                      className: `help-text`,
                      children: `Adresa exactă se completează în oferta finală. Dacă localitatea nu este configurată, administratorul poate adăuga distanța în Cheltuieli → Transport.`,
                    }),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  className: `panel-title`,
                  children: [
                    (0, z.jsxs)(`h2`, {
                      children: [l.length, ` poziții de verificat`],
                    }),
                    (0, z.jsxs)(H, {
                      variant: `outline`,
                      disabled: l.length >= 100,
                      onClick: () => {
                        (I(), u((e) => [...e, vb()]));
                      },
                      children: [(0, z.jsx)(rt, { size: 16 }), `Poziție`],
                    }),
                  ],
                }),
                l.map((t, n) => {
                  let r = ie.find((e) => e.id === t.id),
                    i = ky(t.description, ie),
                    o = [
                      ...i,
                      ...ie.filter((e) => !i.some((t) => t.id === e.id)),
                    ];
                  return (0, z.jsxs)(
                    `section`,
                    {
                      className: `panel wizard-row`,
                      children: [
                        (0, z.jsxs)(`div`, {
                          className: `wizard-row-head`,
                          children: [
                            (0, z.jsxs)(`b`, {
                              children: [
                                n + 1,
                                `. `,
                                t.description || `Produs nou în cerere`,
                              ],
                            }),
                            (0, z.jsx)(H, {
                              variant: `ghost`,
                              size: `icon`,
                              "aria-label": `Elimină poziția ` + (n + 1),
                              onClick: () => {
                                (I(),
                                  u((e) => e.filter((e) => e.key !== t.key)));
                              },
                              children: (0, z.jsx)(ht, { size: 16 }),
                            }),
                          ],
                        }),
                        (0, z.jsxs)(`div`, {
                          className: `wizard-row-fields`,
                          children: [
                            (0, z.jsx)(Q, {
                              label: `Denumirea din cerere / sursă`,
                              children: (0, z.jsx)(Hy, {
                                value: t.description,
                                maxLength: 1e3,
                                onChange: (e) =>
                                  L(t.key, { description: e.target.value }),
                              }),
                            }),
                            (0, z.jsx)(Q, {
                              label: `Produs ELECTRIC · verifică specificațiile`,
                              children: (0, z.jsx)(Z, {
                                label: `Produs ELECTRIC · verifică specificațiile`,
                                value: t.id || `none`,
                                onChange: (e) => {
                                  let n = ie.find((t) => t.id === e);
                                  L(t.key, {
                                    id: e === `none` ? `` : e,
                                    unit:
                                      n && [`pet`, `jars`].includes(n.family)
                                        ? `buc`
                                        : t.unit,
                                    packaging: n?.packaging || ``,
                                  });
                                },
                                options: [
                                  {
                                    value: `none`,
                                    label:
                                      i.length > 1
                                        ? `Mai multe potriviri · alege produsul`
                                        : `Alege produsul exact`,
                                  },
                                  ...o.map((e) => ({
                                    value: e.id,
                                    label:
                                      (i.some((t) => t.id === e.id)
                                        ? `Sugestie · `
                                        : ``) + e.name,
                                  })),
                                ],
                              }),
                            }),
                            (0, z.jsx)(Q, {
                              label: `Cantitate cerută`,
                              children: (0, z.jsx)($, {
                                unit: t.unit || `UM`,
                                value: t.quantity,
                                onChange: (e) => L(t.key, { quantity: e }),
                              }),
                            }),
                            (0, z.jsx)(Q, {
                              label: `Unitate solicitată`,
                              children: (0, z.jsx)(Z, {
                                label: `Unitate solicitată`,
                                value: t.unit || `none`,
                                onChange: (e) =>
                                  L(t.key, {
                                    unit: e === `none` ? `` : e,
                                    sourceUnitsPerOfferUnit: null,
                                  }),
                                options:
                                  r && [`pet`, `jars`].includes(r.family)
                                    ? [{ value: `buc`, label: `buc` }]
                                    : [
                                        { value: `none`, label: `Alege UM` },
                                        ..._b,
                                      ],
                              }),
                            }),
                            r?.packagingOptions?.length > 0 &&
                              (0, z.jsx)(Q, {
                                label: `Ambalare negociată`,
                                children: (0, z.jsx)(Z, {
                                  label: `Ambalare negociată`,
                                  value: t.packaging || r.packaging || `bag`,
                                  onChange: (e) => L(t.key, { packaging: e }),
                                  options: r.packagingOptions,
                                }),
                              }),
                          ],
                        }),
                        r &&
                          (0, z.jsxs)(`p`, {
                            className: `help-text`,
                            children: [
                              r.name,
                              ` · `,
                              r.volumeMl ? `${rv(r.volumeMl)} · ` : ``,
                              r.grams ? `${r.grams} g · ` : ``,
                              r.neck || ``,
                              ` · Unitate de bază: `,
                              r.baseUnit || r.unit,
                              `. Unități validate: `,
                              (r.unitOptions || [r.unit]).join(`, `),
                              `.`,
                              r.family === `jars`
                                ? ` Capacul este inclus.`
                                : ``,
                            ],
                          }),
                        (0, z.jsxs)(`details`, {
                          className: `old-price`,
                          open: a === `file` || t.oldPrice != null,
                          children: [
                            (0, z.jsx)(`summary`, {
                              children: `Prețul furnizorului actual · comparație opțională`,
                            }),
                            (0, z.jsxs)(`div`, {
                              className: `import-columns`,
                              children: [
                                (0, z.jsx)(Q, {
                                  label: `Preț vechi`,
                                  children: (0, z.jsx)($, {
                                    unit:
                                      (t.oldCurrency === `EUR`
                                        ? `€`
                                        : t.oldCurrency === `RON`
                                          ? `lei`
                                          : `monedă`) +
                                      ` / ` +
                                      (t.oldUnit || `UM`),
                                    value: t.oldPrice,
                                    onChange: (e) => L(t.key, { oldPrice: e }),
                                  }),
                                }),
                                (0, z.jsx)(Q, {
                                  label: `Monedă veche`,
                                  children: (0, z.jsx)(Z, {
                                    label: `Monedă veche`,
                                    value: t.oldCurrency || `none`,
                                    onChange: (e) =>
                                      L(t.key, {
                                        oldCurrency: e === `none` ? `` : e,
                                      }),
                                    options: [
                                      { value: `none`, label: `De clarificat` },
                                      { value: `RON`, label: `Lei` },
                                      { value: `EUR`, label: `Euro` },
                                    ],
                                  }),
                                }),
                                (0, z.jsx)(Q, {
                                  label: `UM preț vechi`,
                                  children: (0, z.jsx)(Z, {
                                    label: `UM preț vechi`,
                                    value: t.oldUnit || `none`,
                                    onChange: (e) =>
                                      L(t.key, {
                                        oldUnit: e === `none` ? `` : e,
                                        sourceUnitsPerOfferUnit: null,
                                      }),
                                    options: [
                                      { value: `none`, label: `De clarificat` },
                                      ..._b,
                                    ],
                                  }),
                                }),
                                (0, z.jsx)(Q, {
                                  label: `TVA în prețul vechi`,
                                  children: (0, z.jsx)(Z, {
                                    label: `TVA în prețul vechi`,
                                    value: t.oldVatMode || `none`,
                                    onChange: (e) =>
                                      L(t.key, {
                                        oldVatMode: e === `none` ? `` : e,
                                      }),
                                    options: [
                                      { value: `none`, label: `De clarificat` },
                                      { value: `net`, label: `Fără TVA` },
                                      { value: `gross`, label: `Cu TVA` },
                                    ],
                                  }),
                                }),
                                t.oldVatMode === `gross` &&
                                  (0, z.jsx)(Q, {
                                    label: `Cota TVA veche`,
                                    children: (0, z.jsx)($, {
                                      unit: `%`,
                                      percent: !0,
                                      value: t.oldVatRate,
                                      onChange: (e) =>
                                        L(t.key, { oldVatRate: e }),
                                    }),
                                  }),
                                t.oldUnit &&
                                  t.unit &&
                                  t.oldUnit !== t.unit &&
                                  (0, z.jsx)(Q, {
                                    label: `Conversie din oferta sursă`,
                                    hint: `Factor verificat din specificația furnizorului actual, nu din produsul nostru.`,
                                    children: (0, z.jsx)($, {
                                      unit: t.oldUnit + ` / ` + t.unit,
                                      value: t.sourceUnitsPerOfferUnit,
                                      onChange: (e) =>
                                        L(t.key, {
                                          sourceUnitsPerOfferUnit: e,
                                        }),
                                    }),
                                  }),
                              ],
                            }),
                            t.oldCurrency === `EUR` &&
                              (0, z.jsxs)(`p`, {
                                className: `help-text`,
                                children: [
                                  `Comparația folosește cursul ediției selectate: `,
                                  U(e.fx, 4),
                                  ` lei / EUR.`,
                                ],
                              }),
                          ],
                        }),
                        (0, z.jsx)($y, {
                          checked: t.confirmed,
                          onChange: (e) => L(t.key, { confirmed: e }),
                          children: `Am verificat echivalența produsului, cantitatea, unitatea și datele sursei`,
                        }),
                      ],
                    },
                    t.key,
                  );
                }),
                (0, z.jsxs)(`div`, {
                  className: `wizard-actions`,
                  children: [
                    (0, z.jsxs)(`p`, {
                      children: [
                        l.filter((e) => e.confirmed).length,
                        ` / `,
                        l.length,
                        ` poziții confirmate`,
                      ],
                    }),
                    (0, z.jsxs)(H, {
                      disabled: h || !de,
                      onClick: fe,
                      children: [
                        h
                          ? (0, z.jsx)(Ke, { className: `spin` })
                          : (0, z.jsx)(Ne, { size: 17 }),
                        `Calculează după politica selectată`,
                      ],
                    }),
                  ],
                }),
              ],
            }),
          p === 3 &&
            w &&
            (0, z.jsxs)(`section`, {
              className: `panel`,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `panel-title`,
                  children: [
                    (0, z.jsxs)(`div`, {
                      children: [
                        (0, z.jsx)(`h2`, {
                          children: `Prețurile ELECTRIC și comparația`,
                        }),
                        (0, z.jsxs)(`p`, {
                          children: [
                            w.editionName,
                            ` · toate valorile comparate în lei / UM, fără TVA`,
                          ],
                        }),
                      ],
                    }),
                    (0, z.jsxs)(H, {
                      variant: `outline`,
                      onClick: me,
                      children: [(0, z.jsx)(Re, { size: 16 }), `Excel / CSV`],
                    }),
                  ],
                }),
                (0, z.jsxs)(Mh, {
                  children: [
                    (0, z.jsx)(Nh, {
                      children: (0, z.jsxs)(W, {
                        children: [
                          (0, z.jsx)(G, { children: `Produs / cantitate` }),
                          (0, z.jsx)(G, { children: `Preț vechi` }),
                          (0, z.jsx)(G, { children: `Preț ELECTRIC` }),
                          (0, z.jsx)(G, { children: `Diferență` }),
                          (0, z.jsx)(G, { children: `Verificare` }),
                        ],
                      }),
                    }),
                    (0, z.jsx)(Ph, {
                      children: w.rows.map((e) => {
                        let t = l.find((t) => t.key === e.key);
                        return (0, z.jsxs)(
                          W,
                          {
                            children: [
                              (0, z.jsxs)(K, {
                                children: [
                                  (0, z.jsx)(`b`, {
                                    children: e.product?.name || t.description,
                                  }),
                                  (0, z.jsxs)(`small`, {
                                    className: `cell-small`,
                                    children: [
                                      t.quantity,
                                      ` `,
                                      t.unit,
                                      e.product?.packagingLabel
                                        ? ` · ` + e.product.packagingLabel
                                        : ``,
                                    ],
                                  }),
                                  e.product?.baseUnit !== t.unit &&
                                    e.ok &&
                                    (0, z.jsxs)(`small`, {
                                      className: `cell-small`,
                                      children: [
                                        `Echivalent: `,
                                        U(e.baseQuantity, 3),
                                        ` `,
                                        e.product.baseUnit,
                                      ],
                                    }),
                                ],
                              }),
                              (0, z.jsx)(K, {
                                children:
                                  e.comparison?.oldNet == null
                                    ? `De clarificat`
                                    : _h(e.comparison.oldNet),
                              }),
                              (0, z.jsx)(K, {
                                children: e.ok
                                  ? _h(
                                      e.product.price.net,
                                      e.product.priceDecimals ?? 4,
                                    )
                                  : `Indisponibil`,
                              }),
                              (0, z.jsx)(K, {
                                children:
                                  e.comparison?.difference == null
                                    ? `—`
                                    : (0, z.jsxs)(z.Fragment, {
                                        children: [
                                          _h(e.comparison.difference),
                                          (0, z.jsx)(`small`, {
                                            className: `cell-small`,
                                            children:
                                              e.comparison.percent == null
                                                ? ``
                                                : U(
                                                    e.comparison.percent * 100,
                                                  ) + `%`,
                                          }),
                                        ],
                                      }),
                              }),
                              (0, z.jsx)(K, {
                                children:
                                  e.error ||
                                  e.comparison?.issue ||
                                  `Calcul verificat`,
                              }),
                            ],
                          },
                          e.key,
                        );
                      }),
                    }),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  className: `panel-pad`,
                  children: [
                    (0, z.jsx)(`p`, {
                      className: `help-text`,
                      children: `Un preț vechi incomplet rămâne necomparabil. Oferta ELECTRIC folosește exclusiv prețurile calculate mai sus și va afișa TVA conform tipului de client.`,
                    }),
                    (0, z.jsxs)(`div`, {
                      className: `wizard-actions`,
                      children: [
                        (0, z.jsx)(H, {
                          variant: `outline`,
                          onClick: () => m(2),
                          children: `Înapoi la verificare`,
                        }),
                        (0, z.jsxs)(H, {
                          disabled: !pe || h,
                          onClick: () =>
                            n(
                              O,
                              l.map((e) => ({
                                ...e,
                                packaging: e.packaging || void 0,
                              })),
                            ),
                          children: [
                            `Continuă cu oferta ELECTRIC`,
                            (0, z.jsx)(Ee, { size: 17 }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
        ],
      })
    : (0, z.jsxs)(`section`, {
        className: `panel panel-pad`,
        children: [
          (0, z.jsx)(`h2`, {
            children: `Asistentul folosește politica publicată`,
          }),
          (0, z.jsx)(`p`, {
            children: `Activează o ediție verificată sau selectează o ediție publicată din lista de mai sus. Costurile în lucru nu devin prețuri pentru clienți.`,
          }),
        ],
      });
}
var bb = [
  [`films`, `Folii`],
  [`sacks`, `Saci`],
  [`bags`, `Pungi`],
  [`garbage`, `Saci menajeri`],
  [`courier`, `Plicuri pentru curier`],
  [`vest`, `Sacoșe maiou`],
  [`banana`, `Sacoșe banană`],
  [`food-sets`, `Pungi alimentare la set`],
  [`bags-kg`, `Pungi la kilogram`],
].map(([e, t]) => ({ id: e, name: t }));
function xb(e) {
  return e.flexCategories ?? bb;
}
function Sb({ p: e, state: t, edit: n, locked: r }) {
  if (Ym(e))
    return (0, z.jsxs)(`section`, {
      className: `form-section`,
      children: [
        (0, z.jsx)(`h3`, { children: `Vânzare la bucată` }),
        (0, z.jsxs)(`div`, {
          className: `form-grid`,
          children: [
            (0, z.jsx)(Q, {
              label: `Unitate de vânzare`,
              children: (0, z.jsx)(Hy, { value: `buc`, disabled: !0 }),
            }),
            (0, z.jsx)(Q, {
              label: `Greutate netă · preluată din preformă`,
              children: (0, z.jsx)($, {
                unit: `g / buc`,
                label: `Greutate netă din preformă`,
                value: Xm(t, e),
                onChange: () => {},
                disabled: !0,
              }),
            }),
          ],
        }),
      ],
    });
  let i = e.unitSpecs ?? {
    pieceGrams: null,
    piecesPerRoll: null,
    piecesPerSet: null,
    verified: !1,
  };
  return (0, z.jsxs)(`section`, {
    className: `form-section`,
    children: [
      (0, z.jsx)(`h3`, { children: `Unități și conversii verificate` }),
      (0, z.jsx)(`p`, {
        className: `help-text`,
        children: `Prețul, productivitatea și capacitatea camionului sunt definite în unitatea de bază. Greutatea de conversie este netă, fără tub sau ambalaj.`,
      }),
      (0, z.jsxs)(`div`, {
        className: `form-grid`,
        children: [
          (0, z.jsx)(Q, {
            label: `Unitate de bază pentru calcul`,
            children: (0, z.jsx)(Z, {
              disabled: r,
              value: e.unit,
              onChange: (t) =>
                n((n) => {
                  let r = n.products.find((t) => t.id === e.id);
                  ((r.unit = t),
                    (r.reviewed = !1),
                    r.unitSpecs && (r.unitSpecs.verified = !1));
                }),
              options: by.map((e) => ({ value: e, label: e })),
            }),
          }),
          e.family === `film` &&
            (0, z.jsx)(Q, {
              label: `Categoria flexibilă`,
              children: (0, z.jsx)(Z, {
                disabled: r,
                value: e.flexCategoryId || `none`,
                onChange: (t) =>
                  n((n) => {
                    n.products.find((t) => t.id === e.id).flexCategoryId =
                      t === `none` ? null : t;
                  }),
                options: [
                  { value: `none`, label: `De încadrat` },
                  ...xb(t).map((e) => ({ value: e.id, label: e.name })),
                ],
              }),
            }),
          [`pieceGrams`, `piecesPerRoll`, `piecesPerSet`].map((t, a) =>
            (0, z.jsx)(
              Q,
              {
                label: [
                  `Greutate netă`,
                  `Bucăți într-o rolă`,
                  `Bucăți într-un set`,
                ][a],
                children: (0, z.jsx)($, {
                  unit: {
                    pieceGrams: `g / buc`,
                    piecesPerRoll: `buc / rolă`,
                    piecesPerSet: `buc / set`,
                  }[t],
                  disabled: r,
                  value: i[t],
                  onChange: (r) =>
                    n((n) => {
                      let a = n.products.find((t) => t.id === e.id);
                      a.unitSpecs = { ...i, [t]: r, verified: !1 };
                    }),
                }),
              },
              t,
            ),
          ),
        ],
      }),
      (0, z.jsx)($y, {
        disabled: r,
        checked: i.verified,
        onChange: (t) =>
          n((n) => {
            n.products.find((t) => t.id === e.id).unitSpecs = {
              ...i,
              verified: t,
            };
          }),
        children: `Am verificat gramajul net și componența rolei / setului`,
      }),
      (0, z.jsxs)(`p`, {
        className: `help-text`,
        children: [
          `Unități disponibile în ofertă: `,
          Cy(e).join(`, `),
          `. Fără o conversie validată, se ofertează doar în `,
          e.unit,
          `.`,
        ],
      }),
    ],
  });
}
function Cb({ state: e, edit: t, locked: n, go: r, catalogOnly: i = !1 }) {
  let a = xb(e),
    o = e.products.filter((e) => e.family === `film`),
    s = (e) =>
      t((t) => {
        ((t.flexCategories = structuredClone(xb(t))), e(t.flexCategories, t));
      });
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsxs)(`section`, {
        className: `panel panel-pad`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `panel-title`,
            children: [
              (0, z.jsxs)(`div`, {
                children: [
                  (0, z.jsx)(`h2`, {
                    children: `Secția de ambalaje flexibile`,
                  }),
                  (0, z.jsx)(`p`, {
                    children: `Organizează produsele fără să introduci prețuri sau gramaje provizorii.`,
                  }),
                ],
              }),
              (0, z.jsxs)(H, {
                variant: `outline`,
                disabled: n,
                onClick: () =>
                  s((e) => e.push({ id: gb(), name: `Categorie nouă` })),
                children: [(0, z.jsx)(rt, {}), `Categorie`],
              }),
            ],
          }),
          (0, z.jsxs)(Mh, {
            children: [
              (0, z.jsx)(Nh, {
                children: (0, z.jsxs)(W, {
                  children: [
                    (0, z.jsx)(G, { children: `Categorie` }),
                    (0, z.jsx)(G, { children: `Produse` }),
                    (0, z.jsx)(G, {}),
                  ],
                }),
              }),
              (0, z.jsx)(Ph, {
                children: a.map((e) =>
                  (0, z.jsxs)(
                    W,
                    {
                      children: [
                        (0, z.jsx)(K, {
                          children: (0, z.jsx)(Hy, {
                            disabled: n,
                            "aria-label": `Denumire ` + e.name,
                            value: e.name,
                            onChange: (t) =>
                              s((n) => {
                                n.find((t) => t.id === e.id).name =
                                  t.target.value;
                              }),
                          }),
                        }),
                        (0, z.jsx)(K, {
                          children: o.filter((t) => t.flexCategoryId === e.id)
                            .length,
                        }),
                        (0, z.jsx)(K, {
                          children: (0, z.jsx)(H, {
                            variant: `ghost`,
                            size: `icon`,
                            disabled: n,
                            "aria-label": `Șterge categoria ` + e.name,
                            onClick: () =>
                              s((t, n) => {
                                ((n.flexCategories = t.filter(
                                  (t) => t.id !== e.id,
                                )),
                                  n.products
                                    .filter((t) => t.flexCategoryId === e.id)
                                    .forEach((e) => (e.flexCategoryId = null)));
                              }),
                            children: (0, z.jsx)(ht, { size: 16 }),
                          }),
                        }),
                      ],
                    },
                    e.id,
                  ),
                ),
              }),
            ],
          }),
          (0, z.jsx)(`p`, {
            className: `help-text`,
            children: `Ștergerea unei categorii păstrează produsele; acestea revin la „De încadrat”. Politica familiei Ambalaje flexibile se aplică tuturor, cu excepțiile pe produs definite în Politici comerciale.`,
          }),
        ],
      }),
      !i &&
        (0, z.jsxs)(`section`, {
          className: `panel panel-pad`,
          children: [
            (0, z.jsxs)(`h3`, {
              children: [
                o.length,
                ` produse flexibile · `,
                o.filter((e) => !e.flexCategoryId).length,
                ` de încadrat`,
              ],
            }),
            (0, z.jsx)(`p`, {
              children: `În fișa fiecărui produs alegi categoria, unitatea de calcul și conversiile rolă / kilogram / bucată / set.`,
            }),
            (0, z.jsx)(H, {
              onClick: () => r?.(`costs`),
              children: `Deschide produsele`,
            }),
          ],
        }),
    ],
  });
}
function wb({ state: e, edit: t, locked: n, advanced: r, go: i }) {
  let [a, o] = (0, _.useState)(`pet`),
    [s, c] = (0, _.useState)(null),
    [l, u] = (0, _.useState)(`ml`),
    [d, f] = (0, _.useState)(`all`);
  if (!e.packagingCatalog)
    return (0, z.jsxs)(`section`, {
      className: `panel panel-pad`,
      children: [
        (0, z.jsx)(`h2`, { children: `Ambalare` }),
        (0, z.jsx)(`p`, {
          children: `Configurează ambalarea într-o revizie nouă.`,
        }),
        !n &&
          (0, z.jsx)(H, {
            onClick: () => t((e) => Object.assign(e, iy(e))),
            children: `Activează ambalarea`,
          }),
      ],
    });
  let p = e.packagingCatalog.rows
      .filter((e) => e.family === a)
      .sort((e, t) => e.volumeMl - t.volumeMl),
    m = r && d !== `all`,
    h = Vv(e, { ...e.config, ...(m ? e.expenseOverrides?.[d] : {}) }),
    g = { ...e.config, ...e.expenseOverrides?.[a] },
    v = s == null ? null : s * (l === `L` ? 1e3 : 1),
    y = (e, n) =>
      t((t) => {
        if (e === `shrinkGrams` && t.petCatalogVersion === 1) {
          t.config.shrinkGrams = n;
          return;
        }
        m
          ? ((t.expenseOverrides ??= {}),
            (t.expenseOverrides[d] ??= {}),
            (t.expenseOverrides[d][e] = n))
          : (t.config[e] = n);
      }),
    b = (r, i, a) =>
      (0, z.jsxs)(
        Q,
        {
          label: i,
          children: [
            (0, z.jsx)($, {
              label: i,
              unit: a,
              disabled: n,
              value: h[r],
              onChange: (e) => y(r, e),
            }),
            m &&
              e.expenseOverrides?.[d]?.[r] != null &&
              (0, z.jsx)(`button`, {
                disabled: n,
                className: `text-link`,
                onClick: () =>
                  t((e) => {
                    delete e.expenseOverrides[d][r];
                  }),
                children: `Folosește tariful comun`,
              }),
          ],
        },
        r,
      ),
    x = (e, n, r, i) =>
      t((t) => {
        let a = t.packagingCatalog.rows.find(
          (t) => t.family === e.family && t.volumeMl === e.volumeMl,
        );
        if (n === `shrinkGrams` && t.petCatalogVersion === 1) {
          t.config.shrinkGrams = r;
          for (let e of t.packagingCatalog.rows) e.shrinkGrams = r;
        } else
          n === `palletUnits`
            ? ((a.palletUnits ??= {}), (a.palletUnits[i] = r))
            : (a[n] = r);
        ((a.origins ??= {}),
          (a.origins[n] = {
            kind: `manual`,
            note: `Valoare introdusă manual.`,
          }),
          n === `tray` &&
            r &&
            a.origins.mini?.kind !== `manual` &&
            ((a.mini = Math.max(1, Math.floor(r / 3))),
            (a.palletUnits ??= {}),
            a.palletUnits.tray &&
              (a.palletUnits.mini =
                Math.max(1, Math.floor(a.palletUnits.tray / r)) * 3 * a.mini)));
        for (let e of t.products)
          e.family === a.family &&
            e.volumeMl === a.volumeMl &&
            (e.reviewed = !1);
      }),
    S = (t, n) => {
      try {
        return U(
          ty(
            e,
            {
              family: t.family,
              volumeMl: t.volumeMl,
              unit: `buc`,
              unitsPerPallet: null,
              truckUnits: null,
            },
            g,
            n,
          ).total,
          4,
        );
      } catch {
        return null;
      }
    },
    C = (e) =>
      e === `bag`
        ? [[`bagGrams`, `Gramaj sac / husă`]]
        : e === `tray`
          ? [[`trayGrams`, `Carton`]]
          : [
              [`miniTrayGrams`, `Carton`],
              [`shrinkGrams`, `Folie termo`],
            ];
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsxs)(`section`, {
        className: `panel packaging-compact`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `panel-title`,
            children: [
              (0, z.jsx)(`h2`, { children: `Ambalare după volum` }),
              (0, z.jsx)(Z, {
                label: `Familia ambalării`,
                value: a,
                onChange: (e) => o(e),
                options: Jv.map((e) => ({ value: e, label: gh[e] })),
              }),
            ],
          }),
          (0, z.jsx)(`div`, {
            className: `packing-toolbar`,
            children: (0, z.jsxs)(`span`, {
              children: [
                e.petCatalogVersion === 1 &&
                  (0, z.jsxs)(z.Fragment, {
                    children: [
                      `Folie termo: `,
                      e.config.shrinkGrams,
                      ` g pentru fiecare tăviță mini. `,
                    ],
                  }),
                `Husă → Tăviță standard → Tăviță mini · cantități și costuri editabile`,
              ],
            }),
          }),
          (0, z.jsx)(`div`, {
            className: `compact-table-scroll`,
            children: (0, z.jsxs)(Mh, {
              className: `packaging-unified-table`,
              children: [
                (0, z.jsx)(Nh, {
                  children: (0, z.jsxs)(W, {
                    children: [
                      (0, z.jsx)(G, { children: `Volum` }),
                      (0, z.jsx)(G, {
                        children: `Ambalare · bucăți, gramaj și cost`,
                      }),
                    ],
                  }),
                }),
                (0, z.jsx)(Ph, {
                  children: p.map((i) =>
                    (0, z.jsxs)(
                      W,
                      {
                        children: [
                          (0, z.jsx)(K, {
                            children: (0, z.jsxs)(`div`, {
                              className: `volume-cell`,
                              children: [
                                (0, z.jsx)(`b`, { children: rv(i.volumeMl) }),
                                (0, z.jsx)(H, {
                                  variant: `ghost`,
                                  size: `icon`,
                                  disabled: n,
                                  "aria-label":
                                    `Șterge volumul ` + rv(i.volumeMl),
                                  onClick: () =>
                                    t((e) => {
                                      e.packagingCatalog.rows =
                                        e.packagingCatalog.rows.filter(
                                          (e) =>
                                            e.family !== i.family ||
                                            e.volumeMl !== i.volumeMl,
                                        );
                                      for (let t of e.products)
                                        t.family === i.family &&
                                          t.volumeMl === i.volumeMl &&
                                          (t.reviewed = !1);
                                    }),
                                  children: (0, z.jsx)(ht, { size: 13 }),
                                }),
                              ],
                            }),
                          }),
                          (0, z.jsx)(K, {
                            children: [`bag`, `tray`, `mini`].map((a) => {
                              let o = S(i, a),
                                s = a === `bag` ? `sac` : `tăviță`;
                              return (0, z.jsxs)(
                                `div`,
                                {
                                  className:
                                    `packing-variant packing-variant-` + a,
                                  children: [
                                    (0, z.jsx)(`img`, {
                                      className: `packing-illustration`,
                                      src: `/packaging/` + a + `.png`,
                                      alt: ``,
                                      width: 60,
                                      height: 60,
                                      loading: `lazy`,
                                      decoding: `async`,
                                    }),
                                    (0, z.jsxs)(`div`, {
                                      className: `packing-variant-title`,
                                      children: [
                                        (0, z.jsx)(`b`, { children: Wv[a] }),
                                        (0, z.jsx)(`small`, {
                                          children:
                                            a === `bag`
                                              ? `Fără stretch și palet`
                                              : Gv[a] +
                                                (a === `tray`
                                                  ? ` · fără husă`
                                                  : ` · folie termo`),
                                        }),
                                      ],
                                    }),
                                    (0, z.jsxs)(`div`, {
                                      className: `packing-line`,
                                      children: [
                                        (0, z.jsxs)(`div`, {
                                          className: `packing-fields`,
                                          children: [
                                            (0, z.jsxs)(`label`, {
                                              children: [
                                                (0, z.jsx)(`span`, {
                                                  children: `Bucăți`,
                                                }),
                                                (0, z.jsx)($, {
                                                  label:
                                                    `Bucăți / ` +
                                                    Wv[a] +
                                                    ` · ` +
                                                    rv(i.volumeMl),
                                                  unit: `buc / ` + s,
                                                  disabled: n,
                                                  value: i[a],
                                                  onChange: (e) =>
                                                    x(i, a, e, a),
                                                }),
                                              ],
                                            }),
                                            (0, z.jsx)(`div`, {
                                              className: `packing-weight-fields`,
                                              children: C(a).map(([t, r]) =>
                                                (0, z.jsxs)(
                                                  `label`,
                                                  {
                                                    children: [
                                                      (0, z.jsx)(`span`, {
                                                        children:
                                                          t === `shrinkGrams` &&
                                                          e.petCatalogVersion ===
                                                            1
                                                            ? `Folie termo · consum comun`
                                                            : r,
                                                      }),
                                                      (0, z.jsx)($, {
                                                        label:
                                                          r +
                                                          ` / ` +
                                                          Wv[a] +
                                                          ` · ` +
                                                          rv(i.volumeMl),
                                                        unit: `g / ` + s,
                                                        disabled: n,
                                                        value:
                                                          t === `shrinkGrams` &&
                                                          e.petCatalogVersion ===
                                                            1
                                                            ? e.config
                                                                .shrinkGrams
                                                            : (i[t] ?? g[t]),
                                                        onChange: (e) =>
                                                          x(i, t, e, a),
                                                      }),
                                                    ],
                                                  },
                                                  t,
                                                ),
                                              ),
                                            }),
                                            r &&
                                              a !== `bag` &&
                                              (0, z.jsxs)(`label`, {
                                                children: [
                                                  (0, z.jsx)(`span`, {
                                                    children: `Paletizare`,
                                                  }),
                                                  (0, z.jsx)($, {
                                                    label:
                                                      `Paletizare ` +
                                                      Wv[a] +
                                                      ` · ` +
                                                      rv(i.volumeMl),
                                                    unit: `buc / palet`,
                                                    disabled: n,
                                                    value:
                                                      i.palletUnits?.[a] ??
                                                      g.unitsPallet,
                                                    onChange: (e) =>
                                                      x(i, `palletUnits`, e, a),
                                                  }),
                                                ],
                                              }),
                                          ],
                                        }),
                                        (0, z.jsxs)(`div`, {
                                          className: `packing-unit-cost`,
                                          children: [
                                            (0, z.jsx)(`span`, {
                                              children: `Cost ambalare`,
                                            }),
                                            (0, z.jsxs)(`strong`, {
                                              children: [
                                                o ?? `—`,
                                                ` `,
                                                (0, z.jsx)(`small`, {
                                                  children: `lei/buc`,
                                                }),
                                              ],
                                            }),
                                            !o &&
                                              (0, z.jsx)(`small`, {
                                                children: `Completează tarifele`,
                                              }),
                                          ],
                                        }),
                                      ],
                                    }),
                                    a === `mini` &&
                                    i.tray &&
                                    i.mini !==
                                      Math.max(1, Math.floor(i.tray / 3))
                                      ? (0, z.jsxs)(`div`, {
                                          className: `packing-ratio`,
                                          children: [
                                            (0, z.jsxs)(`span`, {
                                              children: [
                                                `Raport propriu: `,
                                                i.tray,
                                                ` standard / `,
                                                i.mini,
                                                ` mini.`,
                                              ],
                                            }),
                                            (0, z.jsx)(`button`, {
                                              className: `text-link`,
                                              disabled: n,
                                              onClick: () =>
                                                t((e) => {
                                                  let t =
                                                    e.packagingCatalog.rows.find(
                                                      (e) =>
                                                        e.family === i.family &&
                                                        e.volumeMl ===
                                                          i.volumeMl,
                                                    );
                                                  ((t.mini = Math.max(
                                                    1,
                                                    Math.floor(t.tray / 3),
                                                  )),
                                                    (t.origins ??= {}),
                                                    (t.origins.mini = {
                                                      kind: `estimate`,
                                                      note: `Raport standard / mini: 3:1.`,
                                                    }),
                                                    t.palletUnits?.tray &&
                                                      (t.palletUnits.mini =
                                                        Math.max(
                                                          1,
                                                          Math.floor(
                                                            t.palletUnits.tray /
                                                              t.tray,
                                                          ),
                                                        ) *
                                                        3 *
                                                        t.mini));
                                                  for (let n of e.products)
                                                    n.family === t.family &&
                                                      n.volumeMl ===
                                                        t.volumeMl &&
                                                      (n.reviewed = !1);
                                                }),
                                              children: `Aplică raportul 3:1`,
                                            }),
                                          ],
                                        })
                                      : null,
                                  ],
                                },
                                a,
                              );
                            }),
                          }),
                        ],
                      },
                      i.volumeMl,
                    ),
                  ),
                }),
              ],
            }),
          }),
          (0, z.jsxs)(`div`, {
            className: `packaging-add panel-pad`,
            children: [
              (0, z.jsx)(Q, {
                label: `Volum nou`,
                children: (0, z.jsx)($, {
                  label: `Volum nou`,
                  unit: l,
                  disabled: n,
                  value: s,
                  onChange: c,
                }),
              }),
              (0, z.jsx)(Z, {
                label: `Unitatea volumului nou`,
                value: l,
                onChange: u,
                options: [
                  { value: `ml`, label: `ml` },
                  { value: `L`, label: `L` },
                ],
              }),
              (0, z.jsxs)(H, {
                variant: `outline`,
                disabled: n || !v || v <= 0 || p.some((e) => e.volumeMl === v),
                onClick: () => {
                  (t((t) =>
                    t.packagingCatalog.rows.push(
                      e.packagingCatalog?.referenceVersion === 1 &&
                        [`pet`, `jars`].includes(a)
                        ? zv(t, a, v)
                        : {
                            family: a,
                            volumeMl: v,
                            bag: null,
                            tray: null,
                            mini: null,
                          },
                    ),
                  ),
                    c(null));
                },
                children: [(0, z.jsx)(rt, { size: 14 }), `Adaugă`],
              }),
              (0, z.jsxs)(H, {
                variant: `ghost`,
                disabled: n,
                onClick: () => t(ry),
                children: [(0, z.jsx)(it, { size: 14 }), `Volume din catalog`],
              }),
            ],
          }),
          (0, z.jsxs)(`p`, {
            className: `compact-help`,
            children: [
              `Costul include materialele și taxa de ambalaj. Pentru un material nefolosit introdu 0.`,
              i &&
                (0, z.jsxs)(z.Fragment, {
                  children: [
                    ` `,
                    (0, z.jsx)(`button`, {
                      className: `text-link`,
                      onClick: () => i(`expenses`),
                      children: `Transportul se configurează în Cheltuieli → Transport.`,
                    }),
                  ],
                }),
            ],
          }),
        ],
      }),
      (0, z.jsxs)(`details`, {
        className: `panel compact-details`,
        children: [
          (0, z.jsx)(`summary`, {
            children: `Tarife și costuri comune de ambalare`,
          }),
          (0, z.jsxs)(`div`, {
            className: `panel-pad`,
            children: [
              r &&
                (0, z.jsx)(Q, {
                  label: `Aplicare tarife`,
                  children: (0, z.jsx)(Z, {
                    label: `Costuri de ambalare pe secție`,
                    value: d,
                    onChange: f,
                    options: [
                      { value: `all`, label: `Toate secțiile` },
                      ...Jv.map((e) => ({ value: e, label: gh[e] })),
                    ],
                  }),
                }),
              (0, z.jsxs)(`div`, {
                className: `packaging-cost-grid`,
                children: [
                  (0, z.jsxs)(`article`, {
                    className: `packing-cost-bag`,
                    children: [
                      (0, z.jsx)(`h3`, { children: `Sac / husă` }),
                      b(`bagPriceKg`, `Plastic sac / husă`, `lei / kg`),
                    ],
                  }),
                  (0, z.jsxs)(`article`, {
                    className: `packing-cost-tray`,
                    children: [
                      (0, z.jsx)(`h3`, {
                        children: `Tăviță standard · 800 × 1.200mm`,
                      }),
                      b(`trayPrice`, `Carton standard`, `lei / tăviță`),
                    ],
                  }),
                  (0, z.jsxs)(`article`, {
                    className: `packing-cost-mini`,
                    children: [
                      (0, z.jsx)(`h3`, {
                        children: `Tăviță mini · 400 × 800mm`,
                      }),
                      b(`miniTrayPrice`, `Carton mini`, `lei / tăviță`),
                      b(`shrinkPriceKg`, `Folie termo`, `lei / kg`),
                      e.packagingCatalog.referenceVersion === 1 &&
                        (0, z.jsxs)(z.Fragment, {
                          children: [
                            (0, z.jsx)(`small`, {
                              children: `Tarife proprii sau preluare automată din cartonul standard și plasticul pentru husă.`,
                            }),
                            (0, z.jsx)(`button`, {
                              className: `text-link`,
                              disabled: n,
                              onClick: () => {
                                (y(`miniTrayPrice`, null),
                                  y(`shrinkPriceKg`, null));
                              },
                              children: `Preia automat tarifele`,
                            }),
                          ],
                        }),
                    ],
                  }),
                ],
              }),
              (0, z.jsxs)(`div`, {
                className: `packaging-shared trays-only`,
                children: [
                  (0, z.jsx)(`h3`, {
                    children: `Doar pentru tăvițe · stretch și palet`,
                  }),
                  (0, z.jsxs)(`div`, {
                    className: `expense-grid`,
                    children: [
                      b(`stretchPriceKg`, `Stretch`, `lei / kg`),
                      b(`stretchGrams`, `Consum stretch`, `g / palet`),
                      b(`palletPrice`, `Preț palet`, `lei / palet`),
                      b(`palletKg`, `Greutate palet`, `kg / palet`),
                    ],
                  }),
                ],
              }),
              (0, z.jsxs)(`div`, {
                className: `packaging-tax`,
                children: [
                  (0, z.jsx)(`h3`, {
                    children: `Taxa de ambalaj · toate variantele`,
                  }),
                  b(`packagingTax`, `Taxă ambalaje`, `lei / kg`),
                ],
              }),
              r &&
                (0, z.jsxs)(`details`, {
                  className: `compact-details`,
                  children: [
                    (0, z.jsx)(`summary`, {
                      children: `Valori de rezervă pentru volume fără gramaje proprii`,
                    }),
                    (0, z.jsxs)(`div`, {
                      className: `expense-grid`,
                      children: [
                        b(`bagGrams`, `Sac / husă`, `g`),
                        b(`trayGrams`, `Carton standard`, `g`),
                        b(`miniTrayGrams`, `Carton mini`, `g`),
                        b(`shrinkGrams`, `Folie termo`, `g`),
                        b(`unitsPallet`, `Capacitate palet`, `buc / palet`),
                      ],
                    }),
                  ],
                }),
            ],
          }),
        ],
      }),
    ],
  });
}
var Tb = () => ({
  customerContact: ``,
  deliveryCity: ``,
  deliveryAddress: ``,
  paymentTerms: ``,
  deliveryTime: ``,
  orderConditions: ``,
});
function Eb(e) {
  return e.delivery === `exw`
    ? `ELECTRIC SRL · B-dul București nr. 16A, Focșani`
    : [e.deliveryAddress, e.deliveryCity, e.countyName]
        .filter(Boolean)
        .join(`, `);
}
var Db = {
  county: `vrancea`,
  segment: `distributor`,
  delivery: `exw`,
  quantity: 1e3,
};
function Ob(e, t, n) {
  return (t.family === `pet` ? Iy(e, t) : [t]).filter(
    (e) => n === `all` || Fy(e),
  );
}
function kb(e, t, n, r = !0) {
  let i = 0,
    a = 0;
  for (let o of Ly(e.products).filter((e) => t.includes(e.id)))
    for (let t of Ob(e, o, n)) {
      if (!r) {
        t.reviewed = !1;
        continue;
      }
      t.active && gy(e, t, Db).ok ? ((t.reviewed = !0), i++) : a++;
    }
  return { verified: i, skipped: a };
}
function Ab(e, t, n) {
  for (let r of Ly(e.products).filter((e) => t.includes(e.id)))
    for (let t of Ob(e, r, `all`)) t.active = n;
}
function jb(e, t) {
  let n = new Set(
    Ly(e.products)
      .filter((e) => t.includes(e.id))
      .flatMap((t) => Ob(e, t, `all`).map((e) => e.id)),
  );
  return ((e.products = e.products.filter((e) => !n.has(e.id))), n.size);
}
function Mb({ state: e, edit: t, locked: n, p: r, onSelect: i, packaging: a }) {
  let [o, s] = (0, _.useState)(!1),
    [c, l] = (0, _.useState)([]),
    u = Iy(e, r),
    d = e.preforms
      .filter(
        (e) =>
          Fm(e.neck) === Fm(r.neck) &&
          !u.some((t) => t.preformId === e.id && t.active),
      )
      .sort((e, t) => e.grams - t.grams);
  return (0, z.jsxs)(`section`, {
    className: `pet-variants`,
    children: [
      (0, z.jsxs)(`div`, {
        className: `pet-variants-heading`,
        children: [
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsxs)(`h3`, { children: [`Gramaje pentru `, yh(r.neck)] }),
              (0, z.jsx)(`small`, {
                children: `Uzual = ofertă generală. Proiect special = selecție detaliată.`,
              }),
            ],
          }),
          (0, z.jsxs)(H, {
            size: `sm`,
            variant: `outline`,
            disabled: n || !d.length,
            onClick: () => {
              (s(!o), l([]));
            },
            children: [(0, z.jsx)(rt, { size: 14 }), `Adaugă gramaje`],
          }),
        ],
      }),
      o &&
        (0, z.jsxs)(`div`, {
          className: `pet-add-weights`,
          children: [
            (0, z.jsx)(`b`, { children: `Selectează preformele din catalog` }),
            (0, z.jsx)(`div`, {
              children: d.map((e) =>
                (0, z.jsxs)(
                  $y,
                  {
                    checked: c.includes(e.id),
                    onChange: (t) =>
                      l((n) =>
                        t ? [...n, e.id] : n.filter((t) => t !== e.id),
                      ),
                    children: [U(e.grams, 2), ` g`],
                  },
                  e.id,
                ),
              ),
            }),
            (0, z.jsxs)(H, {
              size: `sm`,
              disabled: n || !c.length,
              onClick: () => {
                (t((e) => {
                  for (let t of c) Ry(e, r.id, t, gb());
                }),
                  l([]),
                  s(!1));
              },
              children: [`Adaugă `, c.length || ``, ` gramaje`],
            }),
          ],
        }),
      (0, z.jsxs)(Mh, {
        children: [
          (0, z.jsx)(Nh, {
            children: (0, z.jsxs)(W, {
              children: [
                (0, z.jsx)(G, { children: `Gramaj` }),
                (0, z.jsx)(G, { children: `Ofertare` }),
                (0, z.jsx)(G, { children: `Fabrică / buc` }),
                (0, z.jsx)(G, { children: `Verificat` }),
                (0, z.jsx)(G, {}),
              ],
            }),
          }),
          (0, z.jsx)(Ph, {
            children: u
              .filter((e) => e.active)
              .map((o) => {
                let s = yy(e, o, a);
                return (0, z.jsxs)(
                  W,
                  {
                    "data-selected": r.id === o.id,
                    className: o.petUsual ? `pet-usual-row` : `pet-special-row`,
                    children: [
                      (0, z.jsx)(K, {
                        children: (0, z.jsxs)(`button`, {
                          className: `row-link`,
                          onClick: () => i(o.id),
                          children: [
                            (0, z.jsxs)(`b`, {
                              children: [
                                U(o.grams || 0, o.grams && o.grams % 1 ? 2 : 0),
                                ` g`,
                              ],
                            }),
                            (0, z.jsx)(`small`, {
                              children:
                                r.id === o.id
                                  ? `Selectat pentru configurare`
                                  : `Configurează`,
                            }),
                          ],
                        }),
                      }),
                      (0, z.jsx)(K, {
                        children: (0, z.jsx)(Z, {
                          label: `Ofertare pentru ` + o.grams + ` g`,
                          disabled: n,
                          value: o.petUsual ? `usual` : `special`,
                          onChange: (e) =>
                            t((t) => {
                              t.products.find((e) => e.id === o.id).petUsual =
                                e === `usual`;
                            }),
                          options: [
                            { value: `usual`, label: `Uzual` },
                            { value: `special`, label: `Proiect special` },
                          ],
                        }),
                      }),
                      (0, z.jsx)(K, {
                        children: s.ok
                          ? _h(
                              s.net,
                              { ...e.config, ...e.expenseOverrides?.[o.family] }
                                .rounding,
                            )
                          : (0, z.jsx)(`small`, {
                              title: s.error,
                              children: s.error || `De completat`,
                            }),
                      }),
                      (0, z.jsx)(K, {
                        children: (0, z.jsx)($y, {
                          disabled: n || !s.ok,
                          checked: o.reviewed,
                          onChange: (e) =>
                            t((t) => {
                              t.products.find((e) => e.id === o.id).reviewed =
                                e;
                            }),
                          children: `Da`,
                        }),
                      }),
                      (0, z.jsx)(K, {
                        children: (0, z.jsx)(H, {
                          size: `icon`,
                          variant: `ghost`,
                          "aria-label": `Elimină gramajul ` + o.grams + ` g`,
                          disabled: n || u.filter((e) => e.active).length <= 1,
                          onClick: () => {
                            let e = u.find((e) => e.active && e.id !== o.id);
                            (t((e) => {
                              e.products.find((e) => e.id === o.id).active = !1;
                            }),
                              r.id === o.id && i(e.id));
                          },
                          children: (0, z.jsx)(ht, { size: 14 }),
                        }),
                      }),
                    ],
                  },
                  o.id,
                );
              }),
          }),
        ],
      }),
      (0, z.jsxs)(`p`, {
        className: `compact-help`,
        children: [
          `Prețurile se recalculează din preforma aleasă. Datele tehnice de mai jos aparțin variantei de `,
          (0, z.jsxs)(`b`, { children: [U(r.grams || 0, 2), ` g`] }),
          `. Denumirea și volumul se modifică pentru întregul produs.`,
        ],
      }),
    ],
  });
}
var Nb = [
    `material`,
    `labor`,
    `energy`,
    `packaging`,
    `cap`,
    `overhead`,
    `profit`,
    `other`,
  ],
  Pb = {
    "Materie primă": `material`,
    "Rebuturi material": `material`,
    "Transport materie primă": `material`,
    "Achiziție produs": `material`,
    Salarii: `labor`,
    "Bonuri de masă": `labor`,
    "Energie electrică": `energy`,
    Ambalare: `packaging`,
    "Capac borcan": `cap`,
    "Indirecte de producție": `overhead`,
    "Indirecte generale": `overhead`,
    "Profit în formula de bază": `profit`,
  },
  Fb = new Set([
    `Adaos comercial`,
    `Transport livrare`,
    `Accesorii incluse`,
    `Rotunjire`,
  ]);
function Ib(e, t, n) {
  let r = yy(e, t, n),
    i = { ...e.config, ...e.expenseOverrides?.[t.family] }.rounding,
    a = Object.fromEntries(Nb.map((e) => [e, 0])),
    o = new Set(Object.keys(r.packagingDetails || {})),
    s = Object.entries(r.breakdown || {})
      .filter(([e]) => !Fb.has(e))
      .map(([e, t]) => {
        let n = o.has(e) ? `packaging` : Pb[e] || `other`;
        return ((a[n] += t), { label: e, value: t, group: n });
      }),
    c = r.ok ? r.net : 0,
    l = r.ok ? tv(c - Nb.reduce((e, t) => e + tv(a[t], i), 0), i) : 0;
  return {
    mode: n,
    label: n ? Wv[n] : `Ambalare definită`,
    price: r,
    digits: i,
    total: c,
    groups: a,
    details: s,
    rounding: l,
  };
}
function Lb(e, t) {
  return (
    (t.model || e.categories[t.family].model) !== `purchase` && Xv(e, t)
      ? [`bag`, `tray`, `mini`]
      : [void 0]
  ).map((n) => Ib(e, t, n));
}
function Rb(e, t) {
  let n = e.products.find((e) => e.id === t);
  return n ? (n.family === `pet` ? Iy(e, n) : [n]) : [];
}
function zb(e, t, n) {
  for (let r of Rb(e, t))
    ((r.productionMode = `fixed`),
      (r.machineId = n),
      (r.operators = null),
      (r.energyKw = null),
      (r.reviewed = !1));
}
function Bb(e, t, n) {
  for (let r of Rb(e, t)) ((r.hourlyOutput = n), (r.reviewed = !1));
}
function Vb({ checked: e, onCheckedChange: t, ...n }) {
  return (0, z.jsx)(`input`, {
    ...n,
    type: `checkbox`,
    className: `product-native-check`,
    checked: e === !0,
    "aria-checked": e === `indeterminate` ? `mixed` : e,
    ref: (t) => {
      t && (t.indeterminate = e === `indeterminate`);
    },
    onChange: (e) => t(e.target.checked),
  });
}
var Hb = { bag: ft, tray: Ge, mini: Qe },
  Ub = {
    pet: `Preformă + suflare`,
    hdpe: `Extrudare-suflare`,
    film: `Ambalaje flexibile`,
    injection: `Injecție`,
    purchase: `Produse cumpărate`,
  };
function Wb({ value: e, unit: t, digits: n }) {
  return (0, z.jsxs)(`span`, {
    className: `factory-money`,
    children: [
      (0, z.jsx)(`b`, { children: U(e, n) }),
      (0, z.jsxs)(`small`, { children: [`lei / `, t] }),
    ],
  });
}
function Gb({ cost: e }) {
  return (0, z.jsxs)(`span`, {
    className: `factory-packing`,
    children: [(0, z.jsx)(e.mode ? Hb[e.mode] : Qe, { size: 16 }), e.label],
  });
}
function Kb({ cost: e, p: t }) {
  if (!e.price.ok)
    return (0, z.jsx)(`p`, {
      className: `factory-missing`,
      children: e.price.error,
    });
  let n = e.details.filter((e) => Math.abs(e.value) > 1e-12),
    r = tv(
      e.total - n.reduce((t, n) => t + tv(n.value, e.digits), 0),
      e.digits,
    );
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsxs)(`div`, {
        className: `factory-detail-grid`,
        children: [
          n.map((n) =>
            (0, z.jsxs)(
              `div`,
              {
                children: [
                  (0, z.jsx)(`span`, { children: n.label }),
                  (0, z.jsxs)(`b`, {
                    children: [_h(n.value, e.digits), ` / `, t.unit],
                  }),
                ],
              },
              n.label,
            ),
          ),
          r !== 0 &&
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`span`, { children: `Rotunjire afișare` }),
                (0, z.jsxs)(`b`, {
                  children: [_h(r, e.digits), ` / `, t.unit],
                }),
              ],
            }),
        ],
      }),
      e.price.breakdownNote &&
        (0, z.jsx)(`p`, {
          className: `factory-note`,
          children: e.price.breakdownNote,
        }),
      e.price.supplier &&
        (0, z.jsxs)(`p`, {
          className: `factory-note`,
          children: [
            `Preforma: furnizorul preferat `,
            (0, z.jsx)(`b`, { children: e.price.supplier }),
            `, cu transportul până la Focșani și rebuturile. Cantitățile de ambalaj și taxele sunt incluse mai sus.`,
          ],
        }),
    ],
  });
}
function qb({ state: e, p: t, mode: n, onMode: r }) {
  let i = Lb(e, t),
    a = i.find((e) => e.mode === n) || i[0];
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsx)(`h3`, { children: `Preț de fabrică` }),
      (0, z.jsxs)(`p`, {
        className: `factory-live`,
        children: [(0, z.jsx)(we, { size: 14 }), `Recalculat pe loc`],
      }),
      (0, z.jsx)(`div`, {
        className: `factory-summary-options`,
        children: i.map((e) =>
          (0, z.jsxs)(
            `button`,
            {
              className:
                `factory-summary-option factory-` + (e.mode || `plain`),
              "data-selected": e === a,
              "aria-pressed": e === a,
              onClick: () => e.mode && r(e.mode),
              children: [
                (0, z.jsx)(Gb, { cost: e }),
                e.price.ok
                  ? (0, z.jsx)(Wb, {
                      value: e.total,
                      digits: e.digits,
                      unit: t.unit,
                    })
                  : (0, z.jsx)(`small`, { children: e.price.error }),
              ],
            },
            e.label,
          ),
        ),
      }),
      (0, z.jsxs)(`h4`, {
        className: `factory-detail-heading`,
        children: [`Defalcare · `, a.label.toLocaleLowerCase(`ro-RO`)],
      }),
      (0, z.jsx)(Kb, { cost: a, p: t }),
      (0, z.jsx)(`p`, {
        className: `factory-note`,
        children: `Include indirectele și profitul din formula produsului. Fără TVA, adaos comercial și livrare către client. Salvează pentru a păstra modificările.`,
      }),
    ],
  });
}
function Jb({
  state: e,
  edit: t,
  locked: n,
  rows: r,
  checked: i,
  setChecked: a,
  onSelect: o,
  scope: s,
}) {
  let [c, l] = (0, _.useState)({}),
    [u, d] = (0, _.useState)({}),
    f = (0, _.useMemo)(() => {
      let t = new Map();
      for (let n of r) {
        let r =
            (n.family === `pet` ? Iy(e, n) : [n]).find(
              (e) => e.id === c[Ny(n)] && e.active,
            ) || n,
          i = r.model || e.categories[r.family].model,
          a = r.family + `:` + i;
        (t.has(a) || t.set(a, { family: r.family, model: i, items: [] }),
          t.get(a).items.push({ representative: n, p: r, costs: Lb(e, r) }));
      }
      return t;
    }, [e, r, c]);
  return (0, z.jsxs)(`div`, {
    className: `factory-tables`,
    children: [
      (0, z.jsxs)(`div`, {
        className: `factory-overview-bar`,
        children: [
          (0, z.jsxs)(`span`, {
            className: `factory-live`,
            children: [
              (0, z.jsx)(we, { size: 14 }),
              `Calcul în timp real · `,
              r.length,
              ` produse`,
            ],
          }),
          (0, z.jsx)(`span`, {
            children: `Fiecare cheltuială separat · fără TVA, adaos comercial și livrare`,
          }),
        ],
      }),
      !r.length &&
        (0, z.jsx)(`div`, {
          className: `panel panel-pad`,
          children: `Niciun produs în această selecție. Poți adăuga unul din butonul „Produs”.`,
        }),
      [...f]
        .sort(
          (e, t) =>
            Object.keys(gh).indexOf(e[1].family) -
            Object.keys(gh).indexOf(t[1].family),
        )
        .map(([r, c]) => {
          let f = c.model === `purchase`,
            p = c.items.some((e) => e.costs.some((e) => e.mode)),
            m = [
              `Materie primă`,
              `Rebuturi material`,
              `Transport materie primă`,
              `Achiziție produs`,
              `Salarii`,
              `Bonuri de masă`,
              `Energie electrică`,
              `Sac / husă`,
              `Tăviță standard`,
              `Tăviță mini`,
              `Folie termocontractibilă`,
              `Stretch`,
              `Palet`,
              `Taxe ambalaje`,
              `Capac borcan`,
              `Indirecte de producție`,
              `Indirecte generale`,
              `Profit în formula de bază`,
            ],
            h = new Set(
              c.items.flatMap((e) =>
                e.costs.flatMap((e) => e.details.map((e) => e.label)),
              ),
            ),
            g = [
              ...m.filter((e) => h.has(e)),
              ...[...h].filter((e) => !m.includes(e)),
            ].filter(
              (e) =>
                !f ||
                [`Materie primă`, `Achiziție produs`].includes(e) ||
                c.items.some((t) =>
                  t.costs.some((t) =>
                    t.details.some((t) => t.label === e && t.value !== 0),
                  ),
                ),
            ),
            v = 2 + +!f + +!!p + g.length + 2;
          return (
            f || c.model,
            (0, z.jsxs)(
              `section`,
              {
                className: `panel factory-section`,
                "data-family": c.family,
                children: [
                  (0, z.jsxs)(`div`, {
                    className: `factory-section-heading`,
                    children: [
                      (0, z.jsxs)(`h2`, {
                        children: [
                          gh[c.family],
                          ` `,
                          (0, z.jsxs)(`small`, {
                            children: [c.items.length, ` produse`],
                          }),
                        ],
                      }),
                      (0, z.jsx)(`span`, { children: Ub[c.model] }),
                    ],
                  }),
                  (0, z.jsxs)(Mh, {
                    className:
                      `factory-table` + (f ? ` factory-purchase-table` : ``),
                    children: [
                      (0, z.jsx)(Nh, {
                        children: (0, z.jsxs)(W, {
                          children: [
                            (0, z.jsx)(G, {
                              className: `factory-check`,
                              children: (0, z.jsx)(Vb, {
                                "aria-label": `Selectează ` + gh[c.family],
                                checked: c.items.every((e) =>
                                  i.includes(e.representative.id),
                                ),
                                onCheckedChange: (e) => {
                                  let t = c.items.map(
                                    (e) => e.representative.id,
                                  );
                                  a((n) =>
                                    e === !0
                                      ? [...new Set([...n, ...t])]
                                      : n.filter((e) => !t.includes(e)),
                                  );
                                },
                              }),
                            }),
                            (0, z.jsx)(G, {
                              className: `factory-product-col`,
                              children: `Produs / gramaj`,
                            }),
                            !f &&
                              (0, z.jsx)(G, {
                                className: `factory-machine-col`,
                                children: `Utilaj și producție`,
                              }),
                            p && (0, z.jsx)(G, { children: `Ambalare` }),
                            g.map((e) =>
                              (0, z.jsx)(
                                G,
                                {
                                  className: `factory-number`,
                                  children:
                                    e === `Materie primă`
                                      ? f
                                        ? `Achiziție`
                                        : c.model === `pet`
                                          ? `Preformă`
                                          : e
                                      : e,
                                },
                                e,
                              ),
                            ),
                            (0, z.jsx)(G, {
                              className: `factory-total-head`,
                              children: `Preț fabrică`,
                            }),
                            (0, z.jsx)(G, {
                              className: `factory-review-head`,
                              children: `Verificare / activ`,
                            }),
                          ],
                        }),
                      }),
                      (0, z.jsx)(Ph, {
                        children: c.items.map(
                          ({ representative: r, p: c, costs: m }) => {
                            let h =
                                c.family === `pet`
                                  ? Iy(e, c).filter((e) => e.active)
                                  : [],
                              y = m.length,
                              b = !!u[r.id],
                              x = Ob(e, r, s).filter((e) => e.active),
                              S = x.filter((e) => e.reviewed).length,
                              C = Ob(e, r, `all`),
                              w;
                            if (!f)
                              try {
                                w = my(e, c);
                              } catch {}
                            let T = c.hourlyOutput ?? w?.hourlyOutput ?? null,
                              E = e.machines?.find((e) => e.id === c.machineId),
                              D =
                                c.family === `film`
                                  ? xb(e).find((e) => e.id === c.flexCategoryId)
                                      ?.name
                                  : void 0;
                            return (0, z.jsxs)(
                              _.Fragment,
                              {
                                children: [
                                  m.map((u, m) =>
                                    (0, z.jsxs)(
                                      W,
                                      {
                                        className:
                                          `factory-cost-row factory-` +
                                          (u.mode || `plain`) +
                                          (m === 0 ? ` factory-first` : ``),
                                        "data-product-id": c.id,
                                        "data-packaging":
                                          u.mode || `configured`,
                                        children: [
                                          m === 0 &&
                                            (0, z.jsxs)(z.Fragment, {
                                              children: [
                                                (0, z.jsx)(K, {
                                                  rowSpan: y,
                                                  className: `factory-check`,
                                                  children: (0, z.jsx)(Vb, {
                                                    "aria-label":
                                                      `Selectează ` +
                                                      c.name +
                                                      ` ` +
                                                      c.neck,
                                                    checked: i.includes(r.id),
                                                    onCheckedChange: (e) =>
                                                      a((t) =>
                                                        e === !0
                                                          ? [
                                                              ...new Set([
                                                                ...t,
                                                                r.id,
                                                              ]),
                                                            ]
                                                          : t.filter(
                                                              (e) => e !== r.id,
                                                            ),
                                                      ),
                                                  }),
                                                }),
                                                (0, z.jsxs)(K, {
                                                  rowSpan: y,
                                                  className: `factory-product-col`,
                                                  children: [
                                                    (0, z.jsxs)(`button`, {
                                                      className: `row-link`,
                                                      onClick: () => o(c.id),
                                                      children: [
                                                        (0, z.jsx)(`b`, {
                                                          children: vh(c.name),
                                                        }),
                                                        (0, z.jsxs)(`span`, {
                                                          children: [
                                                            vh(c.neck) ||
                                                              D ||
                                                              c.materialName,
                                                            c.active
                                                              ? ``
                                                              : ` · inactiv`,
                                                          ],
                                                        }),
                                                      ],
                                                    }),
                                                    h.length > 1
                                                      ? (0, z.jsx)(tb, {
                                                          label:
                                                            `Gramaj afișat pentru ` +
                                                            c.name +
                                                            ` ` +
                                                            c.neck,
                                                          value: c.id,
                                                          onChange: (e) =>
                                                            l((t) => ({
                                                              ...t,
                                                              [Ny(c)]: e,
                                                            })),
                                                          options: h.map(
                                                            (t) => ({
                                                              value: t.id,
                                                              label:
                                                                U(
                                                                  Xm(e, t) || 0,
                                                                  3,
                                                                ) +
                                                                ` g · ` +
                                                                (t.petUsual
                                                                  ? `uzual`
                                                                  : `special`),
                                                            }),
                                                          ),
                                                        })
                                                      : Xm(e, c) != null &&
                                                        (0, z.jsxs)(`small`, {
                                                          className: `cell-small`,
                                                          children: [
                                                            U(Xm(e, c), 3),
                                                            ` g`,
                                                            c.family ===
                                                              `pet` &&
                                                            c.petUsual
                                                              ? ` · uzual`
                                                              : ``,
                                                          ],
                                                        }),
                                                    (0, z.jsxs)(`div`, {
                                                      className: `factory-row-actions`,
                                                      children: [
                                                        (0, z.jsxs)(`button`, {
                                                          "aria-expanded": b,
                                                          onClick: () =>
                                                            d((e) => ({
                                                              ...e,
                                                              [r.id]: !b,
                                                            })),
                                                          children: [
                                                            b
                                                              ? (0, z.jsx)(Me, {
                                                                  size: 13,
                                                                })
                                                              : (0, z.jsx)(Ae, {
                                                                  size: 13,
                                                                }),
                                                            `Defalcare`,
                                                          ],
                                                        }),
                                                        (0, z.jsxs)(`button`, {
                                                          "aria-label":
                                                            `Configurează ` +
                                                            c.name +
                                                            ` ` +
                                                            c.neck,
                                                          onClick: () =>
                                                            o(c.id),
                                                          children: [
                                                            (0, z.jsx)(ut, {
                                                              size: 13,
                                                            }),
                                                            `Editează`,
                                                          ],
                                                        }),
                                                      ],
                                                    }),
                                                  ],
                                                }),
                                                !f &&
                                                  (0, z.jsxs)(K, {
                                                    rowSpan: y,
                                                    className: `factory-machine-col`,
                                                    children: [
                                                      (0, z.jsx)(tb, {
                                                        label:
                                                          `Utilaj pentru ` +
                                                          c.name +
                                                          ` ` +
                                                          c.neck,
                                                        disabled: n,
                                                        value:
                                                          c.machineId || `none`,
                                                        onChange: (e) =>
                                                          t((t) =>
                                                            zb(
                                                              t,
                                                              c.id,
                                                              e === `none`
                                                                ? null
                                                                : e,
                                                            ),
                                                          ),
                                                        options: [
                                                          {
                                                            value: `none`,
                                                            label: `Alege utilajul`,
                                                          },
                                                          ...(e.machines || [])
                                                            .filter(
                                                              (e) =>
                                                                (e.active &&
                                                                  e.families.includes(
                                                                    c.family,
                                                                  )) ||
                                                                e.id ===
                                                                  c.machineId,
                                                            )
                                                            .map((e) => ({
                                                              value: e.id,
                                                              label:
                                                                e.name +
                                                                (e.active
                                                                  ? ``
                                                                  : ` · inactiv`),
                                                            })),
                                                        ],
                                                      }),
                                                      (0, z.jsx)($, {
                                                        label:
                                                          `Producție bună pentru ` +
                                                          c.name +
                                                          ` ` +
                                                          c.neck,
                                                        unit:
                                                          c.unit + ` / 24 h`,
                                                        value:
                                                          T == null
                                                            ? null
                                                            : T * 24,
                                                        disabled: n,
                                                        onChange: (e) =>
                                                          t((t) =>
                                                            Bb(
                                                              t,
                                                              c.id,
                                                              e == null
                                                                ? null
                                                                : e / 24,
                                                            ),
                                                          ),
                                                      }),
                                                      (0, z.jsxs)(`div`, {
                                                        className: `factory-machine-note`,
                                                        children: [
                                                          (0, z.jsx)(`span`, {
                                                            children:
                                                              c.hourlyOutput ==
                                                              null
                                                                ? `Productivitate utilaj`
                                                                : `Productivitate proprie`,
                                                          }),
                                                          c.hourlyOutput !=
                                                            null &&
                                                            (0, z.jsx)(
                                                              `button`,
                                                              {
                                                                disabled:
                                                                  n || !E,
                                                                onClick: () =>
                                                                  t((e) =>
                                                                    Bb(
                                                                      e,
                                                                      c.id,
                                                                      null,
                                                                    ),
                                                                  ),
                                                                children: `Preia utilajul`,
                                                              },
                                                            ),
                                                        ],
                                                      }),
                                                      (0, z.jsxs)(`small`, {
                                                        className: `factory-machine-specs`,
                                                        children: [
                                                          w?.energyKw == null
                                                            ? `Consum de completat`
                                                            : U(w.energyKw, 2) +
                                                              ` kW`,
                                                          ` · `,
                                                          w?.operators == null
                                                            ? `Operatori de completat`
                                                            : U(
                                                                w.operators,
                                                                2,
                                                              ) + ` operatori`,
                                                        ],
                                                      }),
                                                    ],
                                                  }),
                                              ],
                                            }),
                                          p &&
                                            (0, z.jsx)(K, {
                                              className: `factory-pack-col`,
                                              children: (0, z.jsx)(Gb, {
                                                cost: u,
                                              }),
                                            }),
                                          u.price.ok
                                            ? (0, z.jsxs)(z.Fragment, {
                                                children: [
                                                  g.map((e) =>
                                                    (0, z.jsx)(
                                                      K,
                                                      {
                                                        className: `factory-number`,
                                                        children: (0, z.jsx)(
                                                          Wb,
                                                          {
                                                            value:
                                                              u.details.find(
                                                                (t) =>
                                                                  t.label === e,
                                                              )?.value || 0,
                                                            digits: u.digits,
                                                            unit: c.unit,
                                                          },
                                                        ),
                                                      },
                                                      e,
                                                    ),
                                                  ),
                                                  (0, z.jsxs)(K, {
                                                    className: `factory-total`,
                                                    children: [
                                                      (0, z.jsx)(
                                                        `span`,
                                                        {
                                                          className: `factory-total-value`,
                                                          children: (0, z.jsx)(
                                                            Wb,
                                                            {
                                                              value: u.total,
                                                              digits: u.digits,
                                                              unit: c.unit,
                                                            },
                                                          ),
                                                        },
                                                        u.total,
                                                      ),
                                                      u.price.breakdownNote &&
                                                        (0, z.jsx)(`small`, {
                                                          className: `factory-rounding`,
                                                          children: `Formulă proprie · vezi defalcarea`,
                                                        }),
                                                      u.rounding !== 0 &&
                                                        (0, z.jsxs)(`small`, {
                                                          title: `Diferența dintre suma componentelor afișate și total`,
                                                          className: `factory-rounding`,
                                                          children: [
                                                            `Rotunjire `,
                                                            _h(
                                                              u.rounding,
                                                              u.digits,
                                                            ),
                                                          ],
                                                        }),
                                                    ],
                                                  }),
                                                ],
                                              })
                                            : (0, z.jsx)(K, {
                                                colSpan: g.length + 1,
                                                children: (0, z.jsx)(`button`, {
                                                  className: `factory-missing`,
                                                  onClick: () => o(c.id),
                                                  children:
                                                    u.price.error ||
                                                    `Completează datele produsului.`,
                                                }),
                                              }),
                                          m === 0 &&
                                            (0, z.jsxs)(K, {
                                              rowSpan: y,
                                              className: `factory-review-cell`,
                                              children: [
                                                (0, z.jsxs)(`label`, {
                                                  className: `check-label`,
                                                  children: [
                                                    (0, z.jsx)(Vb, {
                                                      "aria-label":
                                                        `Verificat ` +
                                                        c.name +
                                                        ` ` +
                                                        c.neck,
                                                      disabled: n || !x.length,
                                                      checked:
                                                        S === x.length && S > 0
                                                          ? !0
                                                          : S > 0
                                                            ? `indeterminate`
                                                            : !1,
                                                      onCheckedChange: (e) => {
                                                        t((t) => {
                                                          let n = kb(
                                                            t,
                                                            [r.id],
                                                            s,
                                                            e === !0,
                                                          );
                                                          n.skipped &&
                                                            F.info(
                                                              `${n.skipped} variante inactive sau cu date lipsă nu au fost verificate.`,
                                                            );
                                                        });
                                                      },
                                                    }),
                                                    (0, z.jsx)(`span`, {
                                                      children: `Verificat`,
                                                    }),
                                                  ],
                                                }),
                                                (0, z.jsxs)(`small`, {
                                                  children: [
                                                    S,
                                                    ` / `,
                                                    x.length,
                                                    ` `,
                                                    s === `usual`
                                                      ? `uzuale`
                                                      : `variante`,
                                                  ],
                                                }),
                                                (0, z.jsxs)(`label`, {
                                                  className: `check-label`,
                                                  children: [
                                                    (0, z.jsx)(Vb, {
                                                      "aria-label":
                                                        `Produs activ ` +
                                                        c.name +
                                                        ` ` +
                                                        c.neck,
                                                      disabled: n,
                                                      checked: C.every(
                                                        (e) => e.active,
                                                      )
                                                        ? !0
                                                        : C.some(
                                                              (e) => e.active,
                                                            )
                                                          ? `indeterminate`
                                                          : !1,
                                                      onCheckedChange: (e) =>
                                                        t((t) =>
                                                          Ab(
                                                            t,
                                                            [r.id],
                                                            e === !0,
                                                          ),
                                                        ),
                                                    }),
                                                    (0, z.jsx)(`span`, {
                                                      children: `Activ`,
                                                    }),
                                                  ],
                                                }),
                                              ],
                                            }),
                                        ],
                                      },
                                      u.label,
                                    ),
                                  ),
                                  b &&
                                    (0, z.jsx)(W, {
                                      className: `factory-details-row`,
                                      children: (0, z.jsx)(K, {
                                        colSpan: v,
                                        children: (0, z.jsx)(`div`, {
                                          className: `factory-expanded`,
                                          children: m.map((e) =>
                                            (0, z.jsxs)(
                                              `section`,
                                              {
                                                className:
                                                  `factory-` +
                                                  (e.mode || `plain`),
                                                children: [
                                                  (0, z.jsx)(`h4`, {
                                                    children: (0, z.jsx)(Gb, {
                                                      cost: e,
                                                    }),
                                                  }),
                                                  (0, z.jsx)(Kb, {
                                                    cost: e,
                                                    p: c,
                                                  }),
                                                ],
                                              },
                                              e.label,
                                            ),
                                          ),
                                        }),
                                      }),
                                    }),
                                ],
                              },
                              r.id,
                            );
                          },
                        ),
                      }),
                    ],
                  }),
                ],
              },
              r,
            )
          );
        }),
      (0, z.jsx)(`p`, {
        className: `factory-note`,
        children: `Gramajul ales în tabel servește previzualizării; nu modifică variantele uzuale. Utilajul și productivitatea se aplică tuturor gramajelor aceluiași volum și filet. Verificarea se aplică gramajelor alese în bara de deasupra tabelului. Modificările costurilor cer reverificarea produselor afectate.`,
      }),
    ],
  });
}
var Yb = [
  { value: `pet`, label: `Preformă + suflare PET` },
  { value: `purchase`, label: `Produs cumpărat` },
  { value: `injection`, label: `Injecție` },
  { value: `hdpe`, label: `Extrudare-suflare PE` },
  { value: `film`, label: `Folie / saci` },
];
function Xb({
  state: e,
  edit: t,
  locked: n,
  advanced: r,
  go: i,
  context: a,
  onFormula: o,
}) {
  let [s, c] = (0, _.useState)(`pet`),
    [l, u] = (0, _.useState)(!1),
    [d, f] = (0, _.useState)(`all`),
    [p, m] = (0, _.useState)(``),
    [h, g] = (0, _.useState)(null),
    [v, y] = (0, _.useState)([]),
    [b, x] = (0, _.useState)(`none`),
    [S, C] = (0, _.useState)(null),
    [w, T] = (0, _.useState)(`24`),
    [E, D] = (0, _.useState)(`bag`),
    [O, ee] = (0, _.useState)(`usual`),
    [te, k] = (0, _.useState)(!1),
    A = (0, _.useMemo)(
      () =>
        Ly(e.products)
          .sort(
            (e, t) =>
              Object.keys(gh).indexOf(e.family) -
              Object.keys(gh).indexOf(t.family),
          )
          .filter(
            (e) =>
              (d === `all` || e.family === d) &&
              `${e.name} ${e.neck}`.toLowerCase().includes(p.toLowerCase()),
          ),
      [e.products, d, p],
    ),
    j = e.products.find((e) => e.id === h),
    M = v.filter((e) => A.some((t) => t.id === e)),
    N = (e, n) =>
      t((t) => {
        e === `name` || e === `volumeMl`
          ? zy(t, h, e, n)
          : e === `hourlyOutput`
            ? Bb(t, h, n)
            : (t.products.find((e) => e.id === h)[e] = n);
      }),
    P =
      new Set(e.products.filter((e) => v.includes(e.id)).map((e) => e.unit))
        .size === 1,
    ne = j ? j.model || e.categories[j.family].model : null,
    re = (t) => [
      { value: `none`, label: `Alege utilajul` },
      ...(e.machines || [])
        .filter((e) => e.active && e.families.includes(t))
        .map((e) => ({ value: e.id, label: e.name })),
    ];
  function ie(e, t, n) {
    zb(e, t, n === `none` ? null : n);
  }
  function ae() {
    let e = gb(),
      n = d === `all` ? s : d;
    (t((t) =>
      t.products.push({
        id: e,
        ...(n === `pet` ? { petGroupId: e, petUsual: !0 } : {}),
        productionMode: `fixed`,
        name: `Produs nou`,
        family: n,
        unit: n === `film` ? `kg` : `buc`,
        neck: ``,
        grams: null,
        volumeMl: null,
        preformId: null,
        capId: null,
        model: null,
        formula: ``,
        machine: ``,
        machineId: null,
        hourlyOutput: null,
        energyKw: null,
        operators: null,
        packUnits: null,
        trayUnits: null,
        unitsPerPallet: null,
        truckUnits: null,
        packaging: `bag`,
        packagingFlags: { bag: !0, tray: !1, stretch: !0, pallet: !1 },
        packagingCost: null,
        acquisition: null,
        materialEurKg: null,
        retailCap: n === `pet` || n === `hdpe` ? null : 0,
        retailHandle: 0,
        includePallet: !1,
        active: !0,
        reviewed: !1,
        note: ``,
        markup: {},
      }),
    ),
      g(e));
  }
  let I = null;
  if (j && ne !== `purchase`)
    try {
      I = my(e, j);
    } catch {}
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsxs)(`div`, {
        className: `list-toolbar`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `search-input`,
            children: [
              (0, z.jsx)(ct, { size: 17 }),
              (0, z.jsx)(Hy, {
                "aria-label": `Caută produs`,
                placeholder: `Caută produs, volum, filet…`,
                value: p,
                onChange: (e) => {
                  (m(e.target.value), y([]));
                },
              }),
            ],
          }),
          (0, z.jsx)(Z, {
            label: `Familia produselor`,
            value: d,
            onChange: (e) => {
              (f(e), y([]), x(`none`));
            },
            options: [{ value: `all`, label: `Toate produsele` }, ...Xy],
          }),
          d !== `all` &&
            (0, z.jsxs)(H, {
              variant: `outline`,
              onClick: () => o?.(d),
              children: [(0, z.jsx)(mt, {}), `Asistent formulă`],
            }),
          (0, z.jsxs)(H, {
            disabled: n,
            onClick: () => (d === `all` ? u(!0) : ae()),
            children: [(0, z.jsx)(rt, {}), `Produs`],
          }),
        ],
      }),
      (0, z.jsx)(`p`, {
        className: `subtle-note`,
        children: `Schimbi utilajul sau productivitatea și vezi imediat noul preț de fabrică, pentru fiecare ambalare. Prețurile sunt pe unitatea produsului, fără TVA, adaos comercial și livrare către client. Transportul de aprovizionare este inclus în materia primă.`,
      }),
      (0, z.jsxs)(`div`, {
        className: `product-review-toolbar`,
        children: [
          (0, z.jsxs)(`label`, {
            className: `check-label`,
            children: [
              (0, z.jsx)(`input`, {
                type: `checkbox`,
                "aria-label": `Selectează toate produsele filtrate`,
                checked: A.length > 0 && A.every((e) => v.includes(e.id)),
                onChange: (e) => y(e.target.checked ? A.map((e) => e.id) : []),
              }),
              `Toate cele `,
              A.length,
              ` produse`,
            ],
          }),
          (0, z.jsx)(tb, {
            label: `Gramaje de verificat`,
            value: O,
            onChange: (e) => ee(e),
            options: [
              { value: `usual`, label: `Verifică gramajele uzuale` },
              {
                value: `all`,
                label: `Verifică toate gramajele, inclusiv speciale`,
              },
            ],
          }),
          (0, z.jsx)(`span`, {
            children: `Un produs = volum + filet. Gramajele sunt variante ale lui.`,
          }),
        ],
      }),
      M.length > 0 &&
        (0, z.jsxs)(`div`, {
          className: `bulk-review-actions`,
          children: [
            (0, z.jsxs)(`b`, { children: [M.length, ` produse selectate`] }),
            (0, z.jsx)(H, {
              disabled: n,
              onClick: () =>
                t((e) => {
                  let t = kb(e, M, O);
                  F.success(
                    `${t.verified} variante verificate. ${t.skipped} inactive sau incomplete au fost omise.`,
                  );
                }),
              children: `Verifică selecția`,
            }),
            (0, z.jsx)(H, {
              variant: `outline`,
              disabled: n,
              onClick: () => t((e) => Ab(e, M, !0)),
              children: `Activează produsele`,
            }),
            (0, z.jsx)(H, {
              variant: `outline`,
              disabled: n,
              onClick: () => t((e) => Ab(e, M, !1)),
              children: `Dezactivează`,
            }),
            (0, z.jsx)(H, {
              variant: `destructive`,
              disabled: n,
              onClick: () => k(!0),
              children: `Șterge selecția`,
            }),
            (0, z.jsx)(H, {
              variant: `ghost`,
              onClick: () => y([]),
              children: `Deselectează`,
            }),
          ],
        }),
      v.length > 0 &&
        (0, z.jsxs)(`details`, {
          className: `bulk-production`,
          children: [
            (0, z.jsx)(`summary`, {
              children: `Alocă utilaj / productivitate selecției`,
            }),
            (0, z.jsxs)(`div`, {
              className: `bulk-bar`,
              children: [
                (0, z.jsxs)(`b`, { children: [v.length, ` produse bifate`] }),
                (0, z.jsx)(Z, {
                  label: `Utilaj pentru selecție`,
                  value: b,
                  onChange: x,
                  options: [
                    { value: `none`, label: `Alege utilajul` },
                    ...(e.machines || [])
                      .filter(
                        (t) =>
                          t.active &&
                          v.every((n) =>
                            t.families.includes(
                              e.products.find((e) => e.id === n).family,
                            ),
                          ),
                      )
                      .map((e) => ({ value: e.id, label: e.name })),
                  ],
                }),
                (0, z.jsx)(Q, {
                  label: `Producție bună (opțional)`,
                  hint: P
                    ? void 0
                    : `Selectează produse cu aceeași unitate pentru a aplica productivitatea.`,
                  children: (0, z.jsx)($, {
                    unit:
                      (new Set(
                        e.products
                          .filter((e) => v.includes(e.id))
                          .map((e) => e.unit),
                      ).size === 1
                        ? e.products.find((e) => v.includes(e.id))?.unit
                        : `UM`) + ` / 24 h`,
                    disabled: n || !P,
                    value: P ? S : null,
                    onChange: C,
                  }),
                }),
                (0, z.jsx)(H, {
                  disabled: n || b === `none`,
                  onClick: () =>
                    t((e) => {
                      v.forEach((t) => {
                        (ie(e, t, b), P && S != null && Bb(e, t, S / 24));
                      });
                    }),
                  children: `Aplică selecției`,
                }),
                (0, z.jsx)(H, {
                  variant: `ghost`,
                  onClick: () => y([]),
                  children: `Deselectează`,
                }),
              ],
            }),
          ],
        }),
      (0, z.jsx)(Jb, {
        state: e,
        edit: t,
        locked: n,
        rows: A,
        scope: O,
        checked: v,
        setChecked: y,
        onSelect: g,
      }),
      (0, z.jsx)(bm, {
        open: te,
        onOpenChange: k,
        children: (0, z.jsxs)(Cm, {
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsxs)(Em, {
                  children: [`Ștergi `, M.length, ` produse?`],
                }),
                (0, z.jsx)(Dm, {
                  children: `Se elimină produsele selectate și toate gramajele lor din catalogul de lucru. Preformele, edițiile publicate și ofertele emise se păstrează. Până la salvare poți folosi „Renunță”.`,
                }),
              ],
            }),
            (0, z.jsx)(H, {
              variant: `outline`,
              onClick: () => k(!1),
              children: `Înapoi`,
            }),
            (0, z.jsx)(H, {
              variant: `destructive`,
              disabled: n,
              onClick: () => {
                (t((e) => jb(e, M)), y([]), k(!1));
              },
              children: `Confirmă ștergerea`,
            }),
          ],
        }),
      }),
      d === `film` &&
        (0, z.jsxs)(`details`, {
          className: `advanced-box`,
          children: [
            (0, z.jsx)(`summary`, {
              children: `Categorii de ambalaje flexibile`,
            }),
            (0, z.jsx)(Cb, { state: e, edit: t, locked: n, catalogOnly: !0 }),
          ],
        }),
      r &&
        d !== `all` &&
        (0, z.jsxs)(`details`, {
          className: `advanced-box`,
          children: [
            (0, z.jsxs)(`summary`, {
              children: [`Modelul de calcul pentru `, gh[d]],
            }),
            (0, z.jsxs)(`div`, {
              className: `form-grid`,
              children: [
                (0, z.jsx)(Q, {
                  label: `Tipul de calcul`,
                  children: (0, z.jsx)(Z, {
                    disabled: n,
                    value: e.categories[d].model,
                    onChange: (e) =>
                      t((t) => {
                        t.categories[d].model = e;
                      }),
                    options: Yb,
                  }),
                }),
                (0, z.jsx)(Q, {
                  label: `Materie primă comună`,
                  children: (0, z.jsx)($, {
                    unit: `€ / kg`,
                    disabled: n,
                    value: e.categories[d].materialEurKg,
                    onChange: (e) =>
                      t((t) => {
                        t.categories[d].materialEurKg = e;
                      }),
                  }),
                }),
                (0, z.jsx)(`div`, {
                  className: `span-2`,
                  children: (0, z.jsx)(Q, {
                    label: `Formula tehnică a familiei`,
                    hint: `Borcanele trebuie să includă capac. Variabile: material, productie, ambalare, capac, indirecte, profit, achizitie, gramaj, curs, rebut.`,
                    children: (0, z.jsx)(nb, {
                      disabled: n,
                      value: e.categories[d].formula,
                      onChange: (e) =>
                        t((t) => {
                          t.categories[d].formula = e.target.value;
                        }),
                    }),
                  }),
                }),
              ],
            }),
          ],
        }),
      (0, z.jsx)(bm, {
        open: l,
        onOpenChange: u,
        children: (0, z.jsxs)(Cm, {
          className: `admin-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, { children: `Adaugă produs` }),
                (0, z.jsx)(Dm, {
                  children: `Alege familia. Formula și cheltuielile vor fi preluate din configurarea ei.`,
                }),
              ],
            }),
            (0, z.jsx)(Q, {
              label: `Familia produsului`,
              children: (0, z.jsx)(Z, {
                value: s,
                onChange: (e) => c(e),
                options: Xy,
              }),
            }),
            (0, z.jsx)(H, {
              disabled: n,
              onClick: () => {
                (u(!1), ae());
              },
              children: `Continuă`,
            }),
          ],
        }),
      }),
      (0, z.jsx)(bm, {
        open: !!j,
        onOpenChange: (e) => !e && g(null),
        children: (0, z.jsxs)(Cm, {
          className: `admin-dialog product-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, {
                  children: j
                    ? vh(j.name) + (j.family === `pet` ? ` · ` + j.neck : ``)
                    : `Produs`,
                }),
                (0, z.jsx)(Dm, {
                  children: `Completezi datele produsului. Cheltuielile și politica comercială se preiau automat.`,
                }),
              ],
            }),
            j &&
              (0, z.jsxs)(`div`, {
                className: `product-sheet`,
                children: [
                  (0, z.jsxs)(`div`, {
                    className: `product-sheet-fields`,
                    children: [
                      (0, z.jsxs)(H, {
                        variant: `outline`,
                        onClick: () => o?.(j.family, j.id),
                        children: [
                          (0, z.jsx)(mt, {}),
                          `Configurează formula cu asistentul`,
                        ],
                      }),
                      (0, z.jsxs)(`section`, {
                        className: `form-section`,
                        children: [
                          (0, z.jsx)(`h3`, { children: `Produsul` }),
                          (0, z.jsxs)(`div`, {
                            className: `form-grid`,
                            children: [
                              (0, z.jsx)(`div`, {
                                className: `span-2`,
                                children: (0, z.jsx)(Q, {
                                  label: `Denumire`,
                                  children: (0, z.jsx)(Hy, {
                                    disabled: n,
                                    value: vh(j.name),
                                    onChange: (e) => N(`name`, e.target.value),
                                  }),
                                }),
                              }),
                              (0, z.jsx)(Q, {
                                label: `Familie`,
                                children: (0, z.jsx)(Z, {
                                  disabled: n || !!j.petGroupId,
                                  value: j.family,
                                  onChange: (e) =>
                                    t((t) => {
                                      let n = t.products.find(
                                        (e) => e.id === j.id,
                                      );
                                      ((n.family = e),
                                        Ym(n) && (n.unit = `buc`),
                                        (n.machineId = null),
                                        (n.model = null),
                                        (n.reviewed = !1));
                                    }),
                                  options: Xy,
                                }),
                              }),
                              (0, z.jsx)(Q, {
                                label: `Volum`,
                                children: (0, z.jsx)(
                                  Qy,
                                  {
                                    label: `Volum produs`,
                                    disabled: n,
                                    value: j.volumeMl,
                                    onChange: (e) => N(`volumeMl`, e),
                                  },
                                  j.id,
                                ),
                              }),
                            ],
                          }),
                        ],
                      }),
                      j.family === `pet` &&
                        j.preformId &&
                        (0, z.jsx)(Mb, {
                          state: e,
                          edit: t,
                          locked: n,
                          p: j,
                          onSelect: g,
                          packaging: E,
                        }),
                      (0, z.jsx)(Sb, { p: j, state: e, edit: t, locked: n }),
                      ne === `purchase`
                        ? (0, z.jsxs)(`section`, {
                            className: `form-section`,
                            children: [
                              (0, z.jsx)(`h3`, { children: `Achiziția` }),
                              (0, z.jsx)(Q, {
                                label: `Preț de achiziție`,
                                children: (0, z.jsx)($, {
                                  unit: `lei / ` + j.unit,
                                  disabled: n,
                                  value: j.acquisition,
                                  onChange: (e) => N(`acquisition`, e),
                                }),
                              }),
                            ],
                          })
                        : (0, z.jsxs)(z.Fragment, {
                            children: [
                              (0, z.jsxs)(`section`, {
                                className: `form-section`,
                                children: [
                                  (0, z.jsx)(`h3`, {
                                    children: `Material și producție`,
                                  }),
                                  (0, z.jsxs)(`div`, {
                                    className: `form-grid`,
                                    children: [
                                      ne === `pet`
                                        ? j.family === `pet` && j.preformId
                                          ? (0, z.jsxs)(`div`, {
                                              className: `span-2 inherited-summary`,
                                              children: [
                                                (0, z.jsxs)(`b`, {
                                                  children: [
                                                    j.neck,
                                                    ` · `,
                                                    U(j.grams || 0, 2),
                                                    ` g`,
                                                  ],
                                                }),
                                                (0, z.jsx)(`span`, {
                                                  children: `Alege un gramaj din tabelul de mai sus.`,
                                                }),
                                              ],
                                            })
                                          : (0, z.jsx)(`div`, {
                                              className: `span-2`,
                                              children: (0, z.jsx)(Q, {
                                                label: `Preformă`,
                                                hint: `Se folosește furnizorul preferat configurat în Preforme & furnizori, cu transport până la Focșani.`,
                                                children: (0, z.jsx)(Z, {
                                                  label: `Preforma produsului`,
                                                  disabled: n,
                                                  value: j.preformId || `none`,
                                                  onChange: (e) =>
                                                    t((t) => {
                                                      let n = t.products.find(
                                                        (e) => e.id === j.id,
                                                      );
                                                      n.preformId =
                                                        e === `none` ? null : e;
                                                      let r = t.preforms.find(
                                                        (t) => t.id === e,
                                                      );
                                                      (r &&
                                                        ((n.grams = r.grams),
                                                        (n.neck = r.neck)),
                                                        (n.reviewed = !1));
                                                    }),
                                                  options: [
                                                    {
                                                      value: `none`,
                                                      label: `Selectează preforma`,
                                                    },
                                                    ...e.preforms.map((e) => ({
                                                      value: e.id,
                                                      label: `${e.neck} · ${U(e.grams)} g · ${e.color}`,
                                                    })),
                                                  ],
                                                }),
                                              }),
                                            })
                                        : (0, z.jsxs)(z.Fragment, {
                                            children: [
                                              (0, z.jsx)(Q, {
                                                label: `Gramaj produs`,
                                                children: (0, z.jsx)($, {
                                                  unit: `g`,
                                                  disabled: n,
                                                  value: j.grams,
                                                  onChange: (e) =>
                                                    N(`grams`, e),
                                                }),
                                              }),
                                              (0, z.jsx)(Q, {
                                                label: `Materie primă`,
                                                children: (0, z.jsx)($, {
                                                  unit: `€ / kg`,
                                                  disabled: n,
                                                  value: j.materialEurKg,
                                                  onChange: (e) =>
                                                    N(`materialEurKg`, e),
                                                }),
                                              }),
                                            ],
                                          }),
                                      (0, z.jsx)(`div`, {
                                        className: `span-2`,
                                        children: (0, z.jsx)(Q, {
                                          label: `Utilaj`,
                                          hint:
                                            j.family === `pet`
                                              ? `Utilajul și productivitatea se aplică tuturor gramajelor acestui produs.`
                                              : void 0,
                                          children: (0, z.jsx)(Z, {
                                            disabled: n,
                                            value: j.machineId || `none`,
                                            onChange: (e) =>
                                              t((t) => ie(t, j.id, e)),
                                            options: re(j.family),
                                          }),
                                        }),
                                      }),
                                      (0, z.jsx)(`div`, {
                                        className: `span-2`,
                                        children: (0, z.jsx)($y, {
                                          disabled: n,
                                          checked: j.hourlyOutput != null,
                                          onChange: (e) =>
                                            N(
                                              `hourlyOutput`,
                                              e ? (I?.hourlyOutput ?? 0) : null,
                                            ),
                                          children: `Productivitate proprie acestui produs`,
                                        }),
                                      }),
                                      (0, z.jsx)(Q, {
                                        label: `Producție bună aproximativă`,
                                        children: (0, z.jsx)($, {
                                          unit:
                                            j.unit +
                                            ` / ` +
                                            (w === `24` ? `24 h` : `oră`),
                                          disabled: n || j.hourlyOutput == null,
                                          value:
                                            I?.hourlyOutput == null
                                              ? null
                                              : I.hourlyOutput * Number(w),
                                          onChange: (e) =>
                                            N(
                                              `hourlyOutput`,
                                              e == null ? null : e / Number(w),
                                            ),
                                        }),
                                      }),
                                      (0, z.jsx)(Q, {
                                        label: `În intervalul`,
                                        children: (0, z.jsx)(Z, {
                                          value: w,
                                          onChange: T,
                                          options: [
                                            { value: `24`, label: `24 de ore` },
                                            { value: `1`, label: `O oră` },
                                          ],
                                        }),
                                      }),
                                    ],
                                  }),
                                  (0, z.jsxs)(`div`, {
                                    className: `inherited-summary`,
                                    children: [
                                      I?.production &&
                                        (0, z.jsxs)(`span`, {
                                          children: [
                                            (0, z.jsx)(`b`, {
                                              children:
                                                I.production.machineName,
                                            }),
                                            ` · `,
                                            I.production.ruleName,
                                            ` · simulare 1.000 `,
                                            j.unit,
                                          ],
                                        }),
                                      (0, z.jsxs)(`span`, {
                                        children: [
                                          `Consum: `,
                                          (0, z.jsx)(`b`, {
                                            children:
                                              I?.energyKw == null
                                                ? `de completat`
                                                : U(I.energyKw) + ` kWh/oră`,
                                          }),
                                        ],
                                      }),
                                      (0, z.jsxs)(`span`, {
                                        children: [
                                          `Operatori: `,
                                          (0, z.jsx)(`b`, {
                                            children:
                                              I?.operators == null
                                                ? `de completat`
                                                : U(I.operators, 2),
                                          }),
                                        ],
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              Xv(e, j)
                                ? (0, z.jsxs)(`section`, {
                                    className: `form-section`,
                                    children: [
                                      (0, z.jsx)(`h3`, {
                                        children: `Ambalare după volum`,
                                      }),
                                      (0, z.jsxs)(`p`, {
                                        className: `help-text`,
                                        children: [
                                          `Bucățile din fiecare ambalaj se preiau din tabelul familiei pentru `,
                                          rv(j.volumeMl),
                                          `.`,
                                        ],
                                      }),
                                      (0, z.jsx)(Q, {
                                        label: `Ambalare implicită la ofertare`,
                                        children: (0, z.jsx)(Z, {
                                          disabled: n,
                                          value: Zv(j),
                                          onChange: (e) =>
                                            N(`defaultPackaging`, e),
                                          options: qv,
                                        }),
                                      }),
                                      (0, z.jsx)(Q, {
                                        label: `Varianta calculată aici`,
                                        children: (0, z.jsx)(Z, {
                                          label: `Simulează ambalarea`,
                                          value: E,
                                          onChange: (e) => D(e),
                                          options: qv,
                                        }),
                                      }),
                                      (0, z.jsx)(`div`, {
                                        className: `packaging-summary`,
                                        children: qv.map((t) =>
                                          (0, z.jsxs)(
                                            `p`,
                                            {
                                              children: [
                                                (0, z.jsx)(`b`, {
                                                  children: t.label,
                                                }),
                                                (0, z.jsxs)(`span`, {
                                                  children: [
                                                    $v(e, j)?.[t.value] ??
                                                      `De completat`,
                                                    ` buc / ambalaj`,
                                                  ],
                                                }),
                                              ],
                                            },
                                            t.value,
                                          ),
                                        ),
                                      }),
                                      (0, z.jsx)(H, {
                                        variant: `outline`,
                                        onClick: () => {
                                          (g(null), i?.(`packaging`));
                                        },
                                        children: `Editează tabelul de ambalare`,
                                      }),
                                      (0, z.jsxs)(`details`, {
                                        children: [
                                          (0, z.jsx)(`summary`, {
                                            children: `Capacități logistice de bază ale produsului`,
                                          }),
                                          (0, z.jsx)(Q, {
                                            label: `Bucăți / palet`,
                                            children: (0, z.jsx)($, {
                                              unit: j.unit + ` / palet`,
                                              disabled: n,
                                              value: j.unitsPerPallet ?? null,
                                              onChange: (e) =>
                                                N(`unitsPerPallet`, e),
                                            }),
                                          }),
                                          (0, z.jsx)(Q, {
                                            label: `Bucăți / camion`,
                                            children: (0, z.jsx)($, {
                                              unit: j.unit + ` / camion`,
                                              disabled: n,
                                              value: j.truckUnits,
                                              onChange: (e) =>
                                                N(`truckUnits`, e),
                                            }),
                                          }),
                                          (0, z.jsx)(`p`, {
                                            className: `help-text`,
                                            children: `Valorile pe volum și ambalare din Ambalare au prioritate față de aceste capacități.`,
                                          }),
                                        ],
                                      }),
                                    ],
                                  })
                                : (0, z.jsxs)(`section`, {
                                    className: `form-section`,
                                    children: [
                                      (0, z.jsx)(`h3`, {
                                        children: `Ce includem în ambalare?`,
                                      }),
                                      (0, z.jsx)(`div`, {
                                        className: `check-grid`,
                                        children: [
                                          [`bag`, `Sac / husă folie`],
                                          [`tray`, `Tăviță carton`],
                                          [`stretch`, `Stretch pe palet`],
                                          [`pallet`, `Palet`],
                                        ].map(([e, r]) =>
                                          (0, z.jsx)(
                                            $y,
                                            {
                                              disabled: n,
                                              checked:
                                                j.packagingFlags?.[e] === !0,
                                              onChange: (n) =>
                                                t((t) => {
                                                  let r = t.products.find(
                                                    (e) => e.id === j.id,
                                                  );
                                                  ((r.packagingFlags ??= {
                                                    bag: !1,
                                                    tray: !1,
                                                    stretch: !1,
                                                    pallet: !1,
                                                  }),
                                                    (r.packagingFlags[e] = n),
                                                    (r.packaging = `bag`));
                                                }),
                                              children: r,
                                            },
                                            e,
                                          ),
                                        ),
                                      }),
                                      (0, z.jsxs)(`div`, {
                                        className: `form-grid`,
                                        children: [
                                          j.packagingFlags?.bag &&
                                            (0, z.jsx)(Q, {
                                              label: `Bucăți / sac sau husă`,
                                              children: (0, z.jsx)($, {
                                                unit: `buc / sac`,
                                                disabled: n,
                                                value: j.packUnits,
                                                onChange: (e) =>
                                                  N(`packUnits`, e),
                                              }),
                                            }),
                                          j.packagingFlags?.tray &&
                                            (0, z.jsx)(Q, {
                                              label: `Bucăți / tăviță`,
                                              children: (0, z.jsx)($, {
                                                unit: `buc / tăviță`,
                                                disabled: n,
                                                value: j.trayUnits,
                                                onChange: (e) =>
                                                  N(`trayUnits`, e),
                                              }),
                                            }),
                                          (j.packagingFlags?.stretch ||
                                            j.packagingFlags?.pallet) &&
                                            (0, z.jsx)(Q, {
                                              label: `Bucăți / palet`,
                                              hint:
                                                `Gol = valoarea comună: ` +
                                                e.config.unitsPallet,
                                              children: (0, z.jsx)($, {
                                                unit: `buc / palet`,
                                                disabled: n,
                                                value: j.unitsPerPallet,
                                                onChange: (e) =>
                                                  N(`unitsPerPallet`, e),
                                              }),
                                            }),
                                        ],
                                      }),
                                    ],
                                  }),
                            ],
                          }),
                      j.family === `jars` &&
                        (0, z.jsxs)(`section`, {
                          className: `form-section`,
                          children: [
                            (0, z.jsx)(`h3`, {
                              children: `Capac inclus pentru fiecare client`,
                            }),
                            (0, z.jsx)(Q, {
                              label: `Capacul borcanului`,
                              children: (0, z.jsx)(Z, {
                                disabled: n,
                                value: j.capId || `none`,
                                onChange: (e) =>
                                  N(`capId`, e === `none` ? null : e),
                                options: [
                                  { value: `none`, label: `Alege capacul` },
                                  ...e.caps.map((e) => ({
                                    value: e.id,
                                    label: e.name,
                                  })),
                                ],
                              }),
                            }),
                          ],
                        }),
                      (0, z.jsxs)(`section`, {
                        className: `form-section`,
                        children: [
                          (0, z.jsx)(`h3`, {
                            children: `Livrare și accesorii`,
                          }),
                          !Xv(e, j) &&
                            (0, z.jsx)(Q, {
                              label: `Produse finite / camion`,
                              children: (0, z.jsx)($, {
                                unit: j.unit + ` / camion`,
                                disabled: n,
                                value: j.truckUnits,
                                onChange: (e) => N(`truckUnits`, e),
                              }),
                            }),
                          (j.family === `pet` || j.family === `hdpe`) &&
                            (0, z.jsxs)(z.Fragment, {
                              children: [
                                (0, z.jsxs)(`div`, {
                                  className: `check-grid`,
                                  children: [
                                    (0, z.jsx)($y, {
                                      disabled: n,
                                      checked: nh(j, !0).cap,
                                      onChange: (e) =>
                                        N(`retailCapIncluded`, e),
                                      children: `Include capac · persoane fizice`,
                                    }),
                                    (0, z.jsx)($y, {
                                      disabled: n || !eh(th(e, j)),
                                      checked: nh(j, !0).handle,
                                      onChange: (e) =>
                                        N(`retailHandleIncluded`, e),
                                      children: `Include mâner · persoane fizice`,
                                    }),
                                  ],
                                }),
                                (0, z.jsxs)(`div`, {
                                  className: `inherited-summary`,
                                  children: [
                                    (0, z.jsxs)(`span`, {
                                      children: [
                                        `Capac `,
                                        vh(th(e, j)),
                                        `: `,
                                        (0, z.jsx)(`b`, {
                                          children:
                                            rh(e, j).cap == null
                                              ? `de completat`
                                              : _h(rh(e, j).cap) + ` / buc`,
                                        }),
                                      ],
                                    }),
                                    (0, z.jsxs)(`span`, {
                                      children: [
                                        `Mâner `,
                                        eh(th(e, j)) ? eh(th(e, j)) + `mm` : ``,
                                        `: `,
                                        (0, z.jsx)(`b`, {
                                          children: eh(th(e, j))
                                            ? rh(e, j).handle == null
                                              ? `de completat`
                                              : _h(rh(e, j).handle) + ` / buc`
                                            : `Nu se aplică`,
                                        }),
                                      ],
                                    }),
                                  ],
                                }),
                                (0, z.jsx)(H, {
                                  variant: `outline`,
                                  onClick: () => {
                                    (g(null), i?.(`preforms`));
                                  },
                                  children: `Completează în Preforme & furnizori → Capace & mânere PF`,
                                }),
                              ],
                            }),
                        ],
                      }),
                      r &&
                        (0, z.jsxs)(`details`, {
                          className: `advanced-box`,
                          children: [
                            (0, z.jsx)(`summary`, {
                              children: `Setări tehnice proprii produsului`,
                            }),
                            (0, z.jsxs)(`div`, {
                              className: `form-grid`,
                              children: [
                                (0, z.jsx)(Q, {
                                  label: `Model propriu`,
                                  children: (0, z.jsx)(Z, {
                                    disabled: n,
                                    value: j.model || `inherit`,
                                    onChange: (e) =>
                                      N(`model`, e === `inherit` ? null : e),
                                    options: [
                                      {
                                        value: `inherit`,
                                        label: `Preia modelul familiei`,
                                      },
                                      ...Yb,
                                    ],
                                  }),
                                }),
                                (0, z.jsx)(Q, {
                                  label: `Consum propriu`,
                                  hint: `Gol = preia valoarea utilajului ales`,
                                  children: (0, z.jsx)($, {
                                    unit: `kW`,
                                    disabled: n,
                                    value: j.energyKw,
                                    onChange: (e) => N(`energyKw`, e),
                                  }),
                                }),
                                (0, z.jsx)(Q, {
                                  label: `Operatori proprii`,
                                  hint: `Gol = preia valoarea utilajului ales`,
                                  children: (0, z.jsx)($, {
                                    unit: `pers.`,
                                    disabled: n,
                                    value: j.operators,
                                    onChange: (e) => N(`operators`, e),
                                  }),
                                }),
                                (0, z.jsx)(`div`, {
                                  className: `span-2`,
                                  children: (0, z.jsx)(Q, {
                                    label: `Formulă proprie (opțional)`,
                                    hint: `Gol = formula familiei. Adaosurile se modifică în Politici comerciale.`,
                                    children: (0, z.jsx)(nb, {
                                      disabled: n,
                                      value: j.formula,
                                      onChange: (e) =>
                                        N(`formula`, e.target.value),
                                    }),
                                  }),
                                }),
                              ],
                            }),
                          ],
                        }),
                      (0, z.jsxs)(`section`, {
                        className: `form-section product-markups`,
                        children: [
                          (0, z.jsx)(`h3`, {
                            children: `Adaos propriu acestui produs`,
                          }),
                          (0, z.jsx)(`p`, {
                            className: `help-text`,
                            children: `Completezi doar categoriile cu procent diferit. Câmp gol = politica familiei și a județului. Procentele sunt adaosuri la cost; 0% este o valoare explicită.`,
                          }),
                          (0, z.jsx)(`div`, {
                            className: `form-grid`,
                            children: Object.entries(hh).map(([e, r]) =>
                              (0, z.jsx)(
                                Q,
                                {
                                  label: r,
                                  children: (0, z.jsx)($, {
                                    label: `Adaos ` + r,
                                    unit: `%`,
                                    percent: !0,
                                    disabled: n,
                                    placeholder: `Preia politica`,
                                    value: j.markup[e] ?? null,
                                    onChange: (n) =>
                                      t((t) => {
                                        let r = t.products.find(
                                          (e) => e.id === j.id,
                                        );
                                        n == null
                                          ? delete r.markup[e]
                                          : ((r.markup[e] = n),
                                            (r.markupOverridesQuantity = !0));
                                      }),
                                  }),
                                },
                                e,
                              ),
                            ),
                          }),
                          (0, z.jsx)($y, {
                            disabled: n,
                            checked: !!j.markupOverridesQuantity,
                            onChange: (e) => N(`markupOverridesQuantity`, e),
                            children: `Procentele proprii au prioritate față de pragurile pe cantitate`,
                          }),
                          (0, z.jsx)(`p`, {
                            className: `help-text`,
                            children: `Schimbarea se salvează în politica comercială și se publică prin activarea ediției.`,
                          }),
                        ],
                      }),
                      (0, z.jsx)(Q, {
                        label: `Observații interne`,
                        children: (0, z.jsx)(nb, {
                          disabled: n,
                          value: Qm(j.note),
                          onChange: (e) => N(`note`, e.target.value),
                        }),
                      }),
                      (0, z.jsx)($y, {
                        disabled: n,
                        checked: j.active,
                        onChange: (e) => N(`active`, e),
                        children: `Produs activ`,
                      }),
                      (0, z.jsx)($y, {
                        disabled: n,
                        checked: j.reviewed,
                        onChange: (e) => N(`reviewed`, e),
                        children: `Am verificat specificațiile și costurile produsului`,
                      }),
                    ],
                  }),
                  (0, z.jsxs)(`aside`, {
                    className: `product-cost-summary`,
                    children: [
                      (0, z.jsx)(qb, { state: e, p: j, mode: E, onMode: D }),
                      (0, z.jsx)(H, {
                        className: `w-full`,
                        onClick: () => g(null),
                        children: `Gata · înapoi la produse`,
                      }),
                    ],
                  }),
                ],
              }),
          ],
        }),
      }),
    ],
  });
}
function Zb({
  state: e,
  edit: t,
  locked: n,
  preform: r,
  result: i = py(e, r),
  onDetails: a,
}) {
  let o = new Set([...i.candidates, ...i.incomplete].map((e) => e.supplierId)),
    s = e.suppliers.filter(
      (e) => o.has(e.id) || (i.manual && e.id === r.preferredSupplierId),
    ),
    c = e.suppliers.find((e) => e.id === r.preferredSupplierId),
    l = i.manual ? (c ? `supplier:` + c.id : `missing`) : `auto_max`;
  i.manual && c && Am(c);
  let u =
      `Furnizor preferat ` +
      yh(r.neck) +
      ` ` +
      U(r.grams, r.grams % 1 ? 2 : 0) +
      ` g`,
    d = () => {
      let e = i.blocking[0] || i.selected;
      e ? a?.(e.preformId, e.supplierId) : c && a?.(r.id, c.id);
    };
  return (0, z.jsxs)(`div`, {
    className: `preform-preference`,
    "data-manual": i.manual,
    children: [
      (0, z.jsx)(tb, {
        label: u,
        value: l,
        disabled: n,
        onChange: (e) => {
          try {
            t((t) => Jm(t, r.id, e === `auto_max` ? null : e.slice(9)));
          } catch (e) {
            F.error(e.message);
          }
        },
        options: [
          { value: `auto_max`, label: `Automat · cost maxim` },
          ...(i.manual && !c
            ? [{ value: `missing`, label: `Alege furnizorul` }]
            : []),
          ...s
            .filter((e) => e.active !== !1 && o.has(e.id))
            .map((t) => {
              let n = i.candidates.find((e) => e.supplierId === t.id);
              return {
                value: `supplier:` + t.id,
                label:
                  Am(t) +
                  (n
                    ? ` · ` + U((n.netUnit * 1e3) / e.config.fx, 2) + ` €/1.000`
                    : ` · de completat`),
              };
            }),
        ],
      }),
      i.selected
        ? (0, z.jsxs)(z.Fragment, {
            children: [
              (0, z.jsxs)(`button`, {
                type: `button`,
                className: `preference-price`,
                disabled: !a,
                "aria-label":
                  `Detalii cost preferat ` + yh(r.neck) + ` ` + r.grams + ` g`,
                onClick: d,
                children: [
                  (0, z.jsx)(`b`, {
                    children: U((i.selected.netUnit * 1e3) / e.config.fx, 2),
                  }),
                  (0, z.jsx)(`small`, { children: ` €/1.000 buc` }),
                ],
              }),
              (0, z.jsxs)(`small`, {
                className: `preference-origin`,
                children: [
                  i.manual ? `Ales manual` : `Automat`,
                  ` · `,
                  i.selected.supplier,
                ],
              }),
            ],
          })
        : (0, z.jsxs)(`button`, {
            type: `button`,
            className: `missing-link preference-error`,
            disabled: !a,
            title: i.error,
            onClick: d,
            children: [
              i.manual
                ? `Preferat de verificat`
                : i.blocking.some((e) => e.stage === `price`)
                  ? `Tarif de completat`
                  : `Date de completat`,
              (0, z.jsx)(`small`, {
                children:
                  i.blocking[0]?.supplier ||
                  (c && Am(c)) ||
                  `Alege o ofertă completă`,
              }),
            ],
          }),
    ],
  });
}
function Qb({ className: e, ...t }) {
  return (0, z.jsx)(Su, {
    "data-slot": `radio-group`,
    className: hm(`grid gap-3`, e),
    ...t,
  });
}
function $b({ className: e, ...t }) {
  return (0, z.jsx)(Du, {
    "data-slot": `radio-group-item`,
    className: hm(
      `aspect-square size-4 shrink-0 rounded-full border border-input text-primary shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:ring-destructive/40`,
      e,
    ),
    ...t,
    children: (0, z.jsx)(ku, {
      "data-slot": `radio-group-indicator`,
      className: `relative flex items-center justify-center`,
      children: (0, z.jsx)(Pe, {
        className: `absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 fill-primary`,
      }),
    }),
  });
}
function ex({ preform: e, locked: t, onChange: n }) {
  let r = (0, _.useId)(),
    i = Tv(e),
    a = Sv(i),
    o = Cv(i),
    s = xv(i);
  return (0, z.jsxs)(`section`, {
    className: `octabin-selector`,
    "aria-label": `Ambalarea preformei`,
    children: [
      (0, z.jsxs)(`figure`, {
        className: `octabin-reference`,
        children: [
          (0, z.jsx)(`img`, {
            src:
              `/packaging/` +
              (i === `small`
                ? `octabin-mini-unwrapped.png`
                : `octabin-large-unwrapped.png`),
            alt:
              i === `small`
                ? `Patru octabine mini fără folie: două pe paletul de jos și două pe paletul intermediar`
                : `Două octabine mari fără folie: fiecare pe propriul palet, cu palet între ele`,
            width: 150,
            height: 160,
          }),
          (0, z.jsxs)(`figcaption`, {
            children: [a, ` `, i === `small` ? `mini` : `mari`, ` · 2 paleți`],
          }),
        ],
      }),
      (0, z.jsxs)(`div`, {
        className: `octabin-controls`,
        children: [
          (0, z.jsx)(Qb, {
            className: `octabin-options`,
            value: i,
            disabled: t,
            "aria-label": `Tip octabin`,
            onValueChange: (e) => n(e),
            children: [`large`, `small`].map((e) =>
              (0, z.jsxs)(
                `label`,
                {
                  className: `octabin-option`,
                  "data-selected": i === e,
                  htmlFor: r + `-` + e,
                  children: [
                    (0, z.jsx)($b, { id: r + `-` + e, value: e }),
                    (0, z.jsxs)(`div`, {
                      children: [
                        (0, z.jsxs)(`b`, {
                          children: [
                            `Octabin `,
                            e === `large` ? `mare` : `mini`,
                          ],
                        }),
                        (0, z.jsxs)(`span`, {
                          children: [
                            xv(e),
                            ` `,
                            e === `large` ? `octabin` : `octabine`,
                            ` / palet · 2 paleți suprapuși`,
                          ],
                        }),
                      ],
                    }),
                  ],
                },
                e,
              ),
            ),
          }),
          (0, z.jsx)(`p`, {
            className: `octabin-stack-note`,
            children:
              i === `small`
                ? `Pe fiecare palet: două mini, una peste alta. Cei doi paleți se suprapun.`
                : `Fiecare octabin stă pe propriul palet. Paletul de sus rămâne între octabine.`,
          }),
          (0, z.jsxs)(`p`, {
            className: `octabin-caption`,
            children: [
              `26 poziții × 2 paleți × `,
              s,
              ` `,
              s === 1 ? `octabin` : `octabine`,
              ` = `,
              (0, z.jsxs)(`b`, { children: [o, ` octabine / camion`] }),
            ],
          }),
          (0, z.jsx)(`p`, {
            className: `octabin-footprint`,
            children: `O poziție la podea: 1.000×1.200mm. Același spațiu: 1 mare = 2 mini.`,
          }),
          (0, z.jsx)(`p`, {
            className: `octabin-total`,
            children: e.unitsPerBox
              ? (0, z.jsxs)(z.Fragment, {
                  children: [
                    (0, z.jsxs)(`span`, {
                      children: [U(e.unitsPerBox * s, 0), ` buc / palet`],
                    }),
                    (0, z.jsxs)(`b`, {
                      children: [U(e.unitsPerBox * a, 0), ` buc / poziție`],
                    }),
                    (0, z.jsxs)(`span`, {
                      children: [U(e.unitsPerBox * o, 0), ` buc / camion`],
                    }),
                  ],
                })
              : `Completează bucățile într-un octabin.`,
          }),
        ],
      }),
    ],
  });
}
function tx({ cap: e }) {
  let t =
    e.unitsPerBox && e.boxesPerPallet ? e.unitsPerBox * e.boxesPerPallet : null;
  return (0, z.jsxs)(`section`, {
    className: `octabin-selector cap-pallet-preview`,
    "aria-label": `Ambalarea capacelor pe palet`,
    children: [
      (0, z.jsxs)(`figure`, {
        className: `octabin-reference`,
        children: [
          (0, z.jsx)(`img`, {
            src: `/packaging/caps-pallet-unwrapped.png`,
            alt: `Cutii de carton cu capace, fără folie, pe un singur palet la bază`,
            width: 150,
            height: 160,
          }),
          (0, z.jsx)(`figcaption`, { children: `1 palet · fără stivuire` }),
        ],
      }),
      (0, z.jsxs)(`div`, {
        className: `octabin-controls`,
        children: [
          (0, z.jsx)(`b`, { children: `Cutii pe un singur palet` }),
          (0, z.jsx)(`p`, {
            className: `octabin-caption`,
            children: `Paleții cu capace nu se suprapun.`,
          }),
          (0, z.jsxs)(`p`, {
            className: `octabin-caption`,
            children: [
              `26 poziții × 1 palet = `,
              (0, z.jsx)(`b`, { children: `26 paleți / camion` }),
            ],
          }),
          (0, z.jsxs)(`p`, {
            className: `octabin-total`,
            children: [
              e.boxesPerPallet != null &&
                (0, z.jsxs)(`span`, {
                  children: [U(e.boxesPerPallet, 0), ` cutii / palet`],
                }),
              t != null &&
                (0, z.jsxs)(z.Fragment, {
                  children: [
                    (0, z.jsxs)(`b`, { children: [U(t, 0), ` buc / palet`] }),
                    (0, z.jsxs)(`span`, {
                      children: [U(t * 26, 0), ` buc / camion`],
                    }),
                  ],
                }),
            ],
          }),
        ],
      }),
    ],
  });
}
function nx({ state: e, edit: t, locked: n, preform: r, offer: i }) {
  let a = e.suppliers.find((e) => e.id === i.supplierId),
    o = Um(a, r.neck, i),
    s = dy(e, r, i),
    c = s.octabinSize ? Cv(s.octabinSize) : 52,
    l = (e) => t((t) => Object.assign(Mm(t, r.id, i.supplierId), e)),
    u = (e) =>
      t((t) =>
        Object.assign(
          t.suppliers.find((e) => e.id === i.supplierId),
          e,
        ),
      ),
    d = (e, n) => {
      try {
        t((t) => Km(t, r.id, i.supplierId, e, n));
      } catch (e) {
        F.error(e.message);
      }
    },
    f = i.inheritShipping
      ? `supplier`
      : i.freightMode === `included`
        ? `included`
        : `own`,
    p = (e) => {
      l(
        e === `supplier`
          ? { inheritShipping: !0 }
          : e === `included`
            ? { inheritShipping: !1, freightMode: `included` }
            : {
                inheritShipping: !1,
                freightMode: `shipment`,
                freight: i.freight ?? s.freight,
                freightCurrency:
                  i.freight == null ? s.freightCurrency : i.freightCurrency,
                octabinsPerShipment: i.octabinsPerShipment ?? c,
              },
      );
    },
    m = null,
    h = null,
    g = ``,
    _ = ``;
  try {
    ((m = uy(e, r, i)?.eur1000 ?? null),
      m ?? (g = `Completează prețul sau tariful preluat de la furnizor.`));
  } catch (e) {
    g = e.message;
  }
  try {
    h = oy(e, s);
  } catch (e) {
    _ = e.message;
  }
  let v = py(e, r),
    y = v.incomplete.filter((e) => e.offerId !== i.id),
    b =
      o.source === `own`
        ? `Preț propriu · doar această preformă`
        : o.source === `standard`
          ? `Tarif pe standard · ` + yh(r.neck)
          : `Tarif general · ` + Am(a),
    x = {
      included: `Inclus în preț`,
      shipment: `Separat`,
      unknown: `De precizat`,
    }[s.freightMode];
  return (0, z.jsxs)(
    `div`,
    {
      className: `offer-editor`,
      children: [
        (0, z.jsxs)(`div`, {
          className: `offer-preference-action`,
          children: [
            (0, z.jsx)(`span`, {
              children:
                v.selected?.offerId === i.id
                  ? `Folosit în calcul · ` +
                    (v.manual ? `ales manual` : `automat`)
                  : `Condițiile acestui furnizor`,
            }),
            (0, z.jsx)(H, {
              size: `sm`,
              variant: `outline`,
              disabled:
                n ||
                a.active === !1 ||
                (v.manual && r.preferredSupplierId === a.id),
              onClick: () => t((e) => Jm(e, r.id, a.id)),
              children:
                v.manual && r.preferredSupplierId === a.id
                  ? `Furnizor preferat`
                  : `Folosește acest furnizor`,
            }),
          ],
        }),
        (0, z.jsxs)(`section`, {
          className: `offer-live-cost`,
          "aria-label": `Costul calculat pentru furnizor`,
          "aria-live": `polite`,
          children: [
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`small`, { children: `Achiziție / 1.000 buc` }),
                (0, z.jsx)(`b`, {
                  children: m == null ? `De completat` : U(m, 4) + ` €`,
                }),
              ],
            }),
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`small`, { children: `Transport / bucată` }),
                (0, z.jsx)(`b`, {
                  children: h == null ? `De completat` : U(h, 6) + ` lei`,
                }),
              ],
            }),
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`small`, {
                  children: `La Focșani / bucată · fără TVA`,
                }),
                (0, z.jsx)(`b`, {
                  children:
                    m == null || h == null || !(e.config.fx > 0)
                      ? `De completat`
                      : U((m * e.config.fx) / 1e3 + h, 6) + ` lei`,
                }),
              ],
            }),
          ],
        }),
        (0, z.jsxs)(`section`, {
          className: `offer-section offer-rate`,
          children: [
            (0, z.jsxs)(`div`, {
              className: `offer-section-head`,
              children: [
                (0, z.jsx)(`h3`, { children: `1. Preț de achiziție` }),
                (0, z.jsx)(`span`, {
                  className: `offer-source`,
                  "data-own": o.source === `own`,
                  children: b,
                }),
              ],
            }),
            (0, z.jsxs)(`div`, {
              className: `form-grid three`,
              children: [
                (0, z.jsx)(Q, {
                  label: `Preț aplicat`,
                  hint: `Valoarea afișată este cea folosită în calcul. Dacă o modifici, devine preț propriu.`,
                  children: (0, z.jsx)($, {
                    label: `Preț aplicat preformei`,
                    unit:
                      (o.currency === `EUR` ? `€` : `lei`) +
                      (o.basis === `kg` ? ` / kg` : ` / 1.000 buc`),
                    disabled: n,
                    value: o.price,
                    onChange: (e) => t((t) => Wm(t, r.id, i.supplierId, e)),
                  }),
                }),
                (0, z.jsx)(Q, {
                  label: `Unitatea prețului`,
                  children: (0, z.jsx)(Z, {
                    label: `Unitatea prețului aplicat`,
                    disabled: n,
                    value: o.basis,
                    onChange: (e) => d(e, o.currency),
                    options: [
                      { value: `kg`, label: `Pe kilogram` },
                      { value: `thousand`, label: `Pe 1.000 bucăți` },
                    ],
                  }),
                }),
                (0, z.jsx)(Q, {
                  label: `Moneda prețului`,
                  children: (0, z.jsx)(Z, {
                    label: `Moneda prețului aplicat`,
                    disabled: n,
                    value: o.currency,
                    onChange: (e) => d(o.basis, e),
                    options: [
                      { value: `EUR`, label: `Euro` },
                      { value: `RON`, label: `Lei` },
                    ],
                  }),
                }),
              ],
            }),
            o.source === `own` &&
              (0, z.jsx)(H, {
                size: `sm`,
                variant: `outline`,
                disabled: n,
                onClick: () => t((e) => Gm(e, r.id, i.supplierId)),
                children: `Reia tariful furnizorului`,
              }),
            g &&
              (0, z.jsx)(`p`, {
                role: `alert`,
                className: `offer-warning`,
                children: g,
              }),
          ],
        }),
        (0, z.jsxs)(`section`, {
          className: `offer-section offer-transport`,
          children: [
            (0, z.jsxs)(`div`, {
              className: `offer-section-head`,
              children: [
                (0, z.jsx)(`h3`, { children: `2. Transport până la Focșani` }),
                (0, z.jsx)(`span`, { className: `offer-source`, children: x }),
              ],
            }),
            (0, z.jsx)(`div`, {
              className: `offer-transport-options`,
              role: `radiogroup`,
              "aria-label": `Sursa transportului`,
              children: [
                {
                  id: `supplier`,
                  name: `Transportul furnizorului`,
                  hint: {
                    included: `Inclus în preț`,
                    shipment: `Separat · tarif furnizor`,
                    unknown: `Condiții de precizat`,
                  }[km(a)],
                },
                {
                  id: `included`,
                  name: `Inclus pentru această preformă`,
                  hint: `Fără cost suplimentar`,
                },
                {
                  id: `own`,
                  name: `Alt transport`,
                  hint: `Cost propriu / lot parțial`,
                },
              ].map((e) =>
                (0, z.jsxs)(
                  `label`,
                  {
                    "data-selected": f === e.id,
                    children: [
                      (0, z.jsx)(`input`, {
                        type: `radio`,
                        name: `transport-` + i.id,
                        value: e.id,
                        checked: f === e.id,
                        disabled: n,
                        onChange: () => p(e.id),
                      }),
                      (0, z.jsxs)(`span`, {
                        children: [
                          (0, z.jsx)(`b`, { children: e.name }),
                          (0, z.jsx)(`small`, { children: e.hint }),
                        ],
                      }),
                    ],
                  },
                  e.id,
                ),
              ),
            }),
            i.inheritShipping &&
              (0, z.jsx)(`div`, {
                className: `offer-supplier-transport`,
                children: (0, z.jsx)(Q, {
                  label: `Condițiile furnizorului · ` + Am(a),
                  hint: `Modificarea se aplică tuturor preformelor care preiau transportul acestui furnizor.`,
                  children: (0, z.jsx)(Z, {
                    label: `Condițiile transportului furnizorului`,
                    value: km(a),
                    disabled: n,
                    onChange: (e) => u({ freightMode: e }),
                    options: [
                      { value: `unknown`, label: `De precizat` },
                      { value: `included`, label: `Inclus în preț` },
                      { value: `shipment`, label: `Separat · camion complet` },
                    ],
                  }),
                }),
              }),
            s.freightMode === `shipment` &&
              (0, z.jsxs)(`div`, {
                className: `form-grid three`,
                children: [
                  (0, z.jsx)(Q, {
                    label: i.inheritShipping
                      ? `Costul cursei · furnizor`
                      : `Costul alocat acestui lot`,
                    hint: i.inheritShipping
                      ? `Camion omogen, complet. Pentru un lot mixt alege „Alt transport”.`
                      : `La un camion mixt introdu doar costul alocat acestui lot.`,
                    children: (0, z.jsx)($, {
                      label: `Cost transport aplicat`,
                      unit:
                        (s.freightCurrency === `EUR` ? `€` : `lei`) +
                        ` / cursă`,
                      value: s.freight,
                      disabled: n,
                      onChange: (e) =>
                        i.inheritShipping
                          ? u({ freight: e })
                          : l({ freight: e }),
                    }),
                  }),
                  (0, z.jsx)(Q, {
                    label: `Moneda transportului`,
                    children: (0, z.jsx)(Z, {
                      label: `Moneda transportului aplicat`,
                      disabled: n,
                      value: s.freightCurrency,
                      onChange: (e) =>
                        i.inheritShipping
                          ? u({ freightCurrency: e })
                          : l({ freightCurrency: e }),
                      options: [
                        { value: `EUR`, label: `Euro` },
                        { value: `RON`, label: `Lei` },
                      ],
                    }),
                  }),
                  (0, z.jsx)(Q, {
                    label: `Octabine în cursă`,
                    hint: i.inheritShipping
                      ? `Capacitate calculată din tipul octabinului.`
                      : `Cel mult ${c} octabine în această cursă.`,
                    children: (0, z.jsx)($, {
                      label: `Octabine în cursă`,
                      unit: `octabine`,
                      value: s.octabinsPerShipment ?? c,
                      disabled: n || i.inheritShipping,
                      onChange: (e) => l({ octabinsPerShipment: e }),
                    }),
                  }),
                ],
              }),
            s.freightMode === `included` &&
              (0, z.jsx)(`p`, {
                className: `offer-success`,
                children: `Transport inclus în prețul de achiziție · 0 lei/buc suplimentar.`,
              }),
            _ &&
              (0, z.jsxs)(`p`, {
                role: `alert`,
                className: `offer-warning`,
                children: [
                  Am(a),
                  `: `,
                  _,
                  i.inheritShipping && s.freightMode === `unknown`
                    ? ` Alege condițiile furnizorului de mai sus sau un transport pentru această preformă.`
                    : ``,
                ],
              }),
          ],
        }),
        (0, z.jsxs)(`section`, {
          className: `offer-section offer-packing`,
          children: [
            (0, z.jsxs)(`div`, {
              className: `offer-section-head`,
              children: [
                (0, z.jsx)(`h3`, { children: `3. Baxare la acest furnizor` }),
                (0, z.jsx)(`span`, {
                  className: `muted`,
                  children:
                    s.freightMode === `included`
                      ? `Opțională pentru calculul transportului`
                      : `Folosită la repartizarea transportului`,
                }),
              ],
            }),
            (0, z.jsx)(Q, {
              label: `Bucăți într-un octabin`,
              children: (0, z.jsx)($, {
                label: `Bucăți într-un octabin`,
                unit: `buc / octabin`,
                disabled: n,
                value: s.unitsPerBox,
                onChange: (e) => l({ unitsPerBox: e }),
              }),
            }),
            (0, z.jsx)(ex, {
              preform: { ...r, ...s },
              locked: n,
              onChange: (e) =>
                l({
                  octabinSize: e,
                  octabinsPerShipment:
                    i.octabinsPerShipment == null
                      ? null
                      : Math.min(i.octabinsPerShipment, Cv(e)),
                }),
            }),
          ],
        }),
        (0, z.jsxs)(`p`, {
          className: `offer-calculation-note`,
          children: [
            Am(a),
            ` · curs `,
            U(e.config.fx, 4),
            ` lei/€. `,
            s.freightMode === `shipment` && s.unitsPerBox && s.freight != null
              ? `${U(s.freight ?? 0, 2)} ${s.freightCurrency === `EUR` ? `€` : `lei`} ÷ ${U(s.unitsPerBox * (s.octabinsPerShipment ?? c), 0)} buc în cursă.`
              : ``,
            ` `,
            v.manual
              ? `Calculul produselor folosește furnizorul ales manual.`
              : `Selecția automată compară costul complet al furnizorilor activi și folosește maximul.`,
          ],
        }),
        !!y.length &&
          !v.manual &&
          (0, z.jsxs)(`p`, {
            role: `alert`,
            className: `offer-warning`,
            children: [
              `Selecția automată rămâne indisponibilă deoarece mai sunt date de completat la alți furnizori: `,
              y.map((e) => e.supplier + `: ` + e.error).join(` `),
            ],
          }),
      ],
    },
    i.id,
  );
}
function rx({ state: e, edit: t, locked: n, supplierId: r, onClose: i }) {
  let a = e.suppliers.find((e) => e.id === r),
    o = new Set(
      e.preformOffers
        ?.filter((e) => e.supplierId === r && e.active)
        .map((e) => e.preformId),
    ),
    s = [
      ...new Set([
        ...e.preforms.filter((e) => o.has(e.id)).map((e) => Fm(e.neck)),
        ...Object.keys(a?.standardRates || {}),
      ]),
    ].sort();
  return (0, z.jsx)(bm, {
    open: !!a,
    onOpenChange: (e) => !e && i(),
    children: (0, z.jsxs)(Cm, {
      className: `admin-dialog`,
      children: [
        (0, z.jsxs)(wm, {
          children: [
            (0, z.jsxs)(Em, {
              children: [`Tarife pe standard · `, a && Am(a)],
            }),
            (0, z.jsx)(Dm, {
              children: `Preț și unitate de tarif pentru fiecare standard. Modificarea actualizează preformele care preiau tariful. Prețurile proprii se păstrează.`,
            }),
          ],
        }),
        a &&
          (0, z.jsxs)(z.Fragment, {
            children: [
              (0, z.jsx)(`p`, {
                className: `subtle-note`,
                children: `Bifează „Tarif general” pentru a folosi prețul general al furnizorului. Un tarif separat lăsat gol trebuie completat. La schimbarea unității introduci un tarif nou.`,
              }),
              (0, z.jsxs)(Mh, {
                className: `stable-table standard-rates-table`,
                children: [
                  (0, z.jsx)(Nh, {
                    children: (0, z.jsxs)(W, {
                      children: [
                        (0, z.jsx)(G, { children: `Standard` }),
                        (0, z.jsx)(G, { children: `Tarif general` }),
                        (0, z.jsx)(G, { children: `Preț` }),
                        (0, z.jsx)(G, { children: `Preforme` }),
                      ],
                    }),
                  }),
                  (0, z.jsxs)(Ph, {
                    children: [
                      s.map((r) => {
                        let i = Im(a, r),
                          s = e.preforms.filter(
                            (e) => o.has(e.id) && Fm(e.neck) === r,
                          ).length;
                        return (0, z.jsxs)(
                          W,
                          {
                            children: [
                              (0, z.jsx)(K, {
                                children: (0, z.jsx)(`b`, { children: yh(r) }),
                              }),
                              (0, z.jsx)(K, {
                                children: (0, z.jsx)($y, {
                                  disabled: n,
                                  checked: !i,
                                  onChange: (e) =>
                                    t((t) =>
                                      e
                                        ? Bm(t, a.id, r)
                                        : zm(t, a.id, r, Rm(a, r)),
                                    ),
                                  children: `Tarif general`,
                                }),
                              }),
                              (0, z.jsxs)(K, {
                                children: [
                                  (0, z.jsx)(Z, {
                                    label: `Unitate tarif ` + r,
                                    disabled: n || !i,
                                    value: Lm(a, r),
                                    onChange: (e) =>
                                      t((t) => zm(t, a.id, r, null, e)),
                                    options: [
                                      { value: `kg`, label: `€/kg` },
                                      {
                                        value: `thousand`,
                                        label: `€/1.000 buc`,
                                      },
                                    ],
                                  }),
                                  (0, z.jsx)($, {
                                    unit:
                                      Lm(a, r) === `kg`
                                        ? `€ / kg`
                                        : `€ / 1.000 buc`,
                                    label: `Tarif ` + r + ` ` + Am(a),
                                    disabled: n || !i,
                                    value: Rm(a, r),
                                    onChange: (e) =>
                                      t((t) => zm(t, a.id, r, e)),
                                  }),
                                ],
                              }),
                              (0, z.jsx)(K, { children: s }),
                            ],
                          },
                          r,
                        );
                      }),
                      !s.length &&
                        (0, z.jsx)(W, {
                          children: (0, z.jsx)(K, {
                            colSpan: 4,
                            children: `Adaugă mai întâi preformele oferite de acest furnizor în tabel.`,
                          }),
                        }),
                    ],
                  }),
                ],
              }),
              (0, z.jsx)(H, {
                onClick: i,
                children: `Gata · înapoi la furnizori`,
              }),
            ],
          }),
      ],
    }),
  });
}
function ix({ state: e, cap: t, context: n }) {
  let r = null,
    i = ``,
    a = null;
  try {
    ((a = oy(e, t)), (r = sy(e, t.id)));
  } catch (e) {
    i = e.message;
  }
  let o = e.products.filter(
    (e) => e.active && e.family === `jars` && e.capId === t.id,
  );
  return (0, z.jsxs)(`section`, {
    className: `cap-cost-preview`,
    "aria-label": `Calcul în timp real capac`,
    "aria-live": `polite`,
    children: [
      (0, z.jsxs)(`div`, {
        className: `cap-cost-grid`,
        children: [
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsx)(`small`, { children: `Achiziție` }),
              (0, z.jsx)(`b`, {
                children: r ? _h(r.acquisition, 6) : `De completat`,
              }),
              (0, z.jsx)(`span`, { children: `/ buc` }),
            ],
          }),
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsx)(`small`, { children: `Transport până la Focșani` }),
              (0, z.jsx)(`b`, {
                "data-testid": `cap-inbound`,
                children: a == null ? `De completat` : _h(a, 6),
              }),
              (0, z.jsx)(`span`, { children: `/ buc` }),
            ],
          }),
          (0, z.jsxs)(`div`, {
            className: `cap-cost-total`,
            children: [
              (0, z.jsx)(`small`, { children: `Cost complet capac` }),
              (0, z.jsx)(`b`, {
                "data-testid": `cap-landed`,
                children: r ? _h(r.total, 6) : `De completat`,
              }),
              (0, z.jsx)(`span`, { children: `/ buc · fără TVA` }),
            ],
          }),
        ],
      }),
      i &&
        (0, z.jsx)(`p`, {
          className: `error-banner`,
          role: `alert`,
          children: i,
        }),
      (0, z.jsxs)(`p`, {
        className: `help-text`,
        children: [
          t.freightMode === `included`
            ? `Transportul este inclus în achiziție; nu se adaugă din nou.`
            : t.freightMode === `shipment`
              ? `Transport / bucată = costul livrării în lei ÷ (bucăți / cutie × cutii / palet × paleți livrați).`
              : `Precizează condiția de transport pentru a calcula totalul.`,
          ` Achiziția rămâne tariful furnizorului. Costul complet se preia automat în borcanele asociate.`,
        ],
      }),
      !!o.length &&
        (0, z.jsxs)(`details`, {
          className: `cap-impact`,
          children: [
            (0, z.jsxs)(`summary`, {
              children: [
                `Prețuri borcane actualizate · `,
                o.length,
                ` produse`,
              ],
            }),
            (0, z.jsxs)(`p`, {
              className: `help-text`,
              children: [
                hh[n.segment],
                ` · `,
                e.counties.find((e) => e.id === n.county)?.name,
                ` · `,
                n.delivery === `exw`
                  ? `ridicare din fabrică`
                  : `livrare ` + n.delivery,
                ` · `,
                n.quantity ?? 1e3,
                ` buc / produs. Prețurile sunt fără TVA.`,
              ],
            }),
            (0, z.jsx)(`div`, {
              children: o.map((t) => {
                let r = gy(e, t, n);
                return (0, z.jsxs)(
                  `div`,
                  {
                    className: `cap-impact-row`,
                    children: [
                      (0, z.jsx)(`span`, { children: t.name }),
                      (0, z.jsx)(`b`, {
                        children: r.ok
                          ? _h(r.net, e.config.rounding) + ` / buc`
                          : r.error,
                      }),
                    ],
                  },
                  t.id,
                );
              }),
            }),
          ],
        }),
      (0, z.jsx)(`p`, {
        className: `help-text`,
        children: `Salvează modificările și activează revizia pentru a folosi noile prețuri în ofertele agenților. Ofertele deja emise își păstrează prețurile.`,
      }),
    ],
  });
}
function ax({ className: e, orientation: t = `horizontal`, ...n }) {
  return (0, z.jsx)(Qd, {
    "data-slot": `tabs`,
    "data-orientation": t,
    orientation: t,
    className: hm(
      `group/tabs flex gap-2 data-[orientation=horizontal]:flex-col`,
      e,
    ),
    ...n,
  });
}
var ox = vm(
  `group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none`,
  {
    variants: {
      variant: { default: `bg-muted`, line: `gap-1 bg-transparent` },
    },
    defaultVariants: { variant: `default` },
  },
);
function sx({ className: e, variant: t = `default`, ...n }) {
  return (0, z.jsx)($d, {
    "data-slot": `tabs-list`,
    "data-variant": t,
    className: hm(ox({ variant: t }), e),
    ...n,
  });
}
function cx({ className: e, ...t }) {
  return (0, z.jsx)(ef, {
    "data-slot": `tabs-trigger`,
    className: hm(
      `relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 group-data-[variant=default]/tabs-list:data-[state=active]:shadow-sm group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
      `group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent`,
      `data-[state=active]:bg-background data-[state=active]:text-foreground dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 dark:data-[state=active]:text-foreground`,
      `after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100`,
      e,
    ),
    ...t,
  });
}
function lx({ state: e, edit: t, locked: n }) {
  let r = e.retailAccessories;
  if (!r)
    return (0, z.jsx)(`section`, {
      className: `panel panel-pad`,
      children: (0, z.jsx)(`p`, {
        children: `Această versiune păstrează costurile accesoriilor în fiecare produs. Tabelul comun este disponibil în revizia nouă.`,
      }),
    });
  let i = [
      ...new Map(
        [
          ...r.caps.map((e) => e.standard),
          ...e.preforms.map((e) => e.neck),
          ...e.products.filter((e) => e.family === `hdpe`).map((e) => e.neck),
        ]
          .filter((e) => e.trim() && ![`105`, `105MM`].includes($m(e)))
          .map((e) => [$m(e), e]),
      ).values(),
    ],
    a = (e) => {
      for (let t of e.products)
        (t.family === `pet` || t.family === `hdpe`) && (t.reviewed = !1);
    };
  return (0, z.jsxs)(`section`, {
    className: `panel retail-accessory-panel`,
    children: [
      (0, z.jsx)(`div`, {
        className: `panel-title`,
        children: (0, z.jsxs)(`div`, {
          children: [
            (0, z.jsx)(`h2`, { children: `Capace & mânere · persoane fizice` }),
            (0, z.jsx)(`p`, {
              children: `Costuri fără TVA. Produsele preiau automat prețul potrivit standardului, când accesoriul este inclus.`,
            }),
          ],
        }),
      }),
      (0, z.jsxs)(`div`, {
        className: `retail-accessory-tables`,
        children: [
          (0, z.jsx)(`div`, {
            children: (0, z.jsxs)(Mh, {
              className: `stable-table`,
              children: [
                (0, z.jsx)(Nh, {
                  children: (0, z.jsxs)(W, {
                    children: [
                      (0, z.jsx)(G, { children: `Standard capac` }),
                      (0, z.jsx)(G, { children: `Cost capac` }),
                      (0, z.jsx)(G, { children: `Mâner compatibil` }),
                    ],
                  }),
                }),
                (0, z.jsx)(Ph, {
                  children: i.map((e) =>
                    (0, z.jsxs)(
                      W,
                      {
                        children: [
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)(`b`, { children: vh(e) }),
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)($, {
                              label: `Cost capac ` + vh(e),
                              unit: `lei / buc`,
                              disabled: n,
                              value: r.caps.find(
                                (t) => $m(t.standard) === $m(e),
                              )?.price,
                              onChange: (n) =>
                                t((t) => {
                                  let r = t.retailAccessories.caps.find(
                                    (t) => $m(t.standard) === $m(e),
                                  );
                                  (r
                                    ? (r.price = n)
                                    : t.retailAccessories.caps.push({
                                        standard: e,
                                        price: n,
                                      }),
                                    a(t));
                                }),
                            }),
                          }),
                          (0, z.jsx)(K, {
                            children: eh(e) ? eh(e) + `mm` : `—`,
                          }),
                        ],
                      },
                      $m(e),
                    ),
                  ),
                }),
              ],
            }),
          }),
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsxs)(Mh, {
                className: `stable-table`,
                children: [
                  (0, z.jsx)(Nh, {
                    children: (0, z.jsxs)(W, {
                      children: [
                        (0, z.jsx)(G, { children: `Mâner` }),
                        (0, z.jsx)(G, { children: `Cost mâner` }),
                      ],
                    }),
                  }),
                  (0, z.jsx)(Ph, {
                    children: r.handles.map((e) =>
                      (0, z.jsxs)(
                        W,
                        {
                          children: [
                            (0, z.jsx)(K, {
                              children: (0, z.jsxs)(`b`, {
                                children: [e.diameter, `mm`],
                              }),
                            }),
                            (0, z.jsx)(K, {
                              children: (0, z.jsx)($, {
                                label: `Cost mâner ` + e.diameter + `mm`,
                                unit: `lei / buc`,
                                disabled: n,
                                value: e.price,
                                onChange: (n) =>
                                  t((t) => {
                                    ((t.retailAccessories.handles.find(
                                      (t) => t.diameter === e.diameter,
                                    ).price = n),
                                      a(t));
                                  }),
                              }),
                            }),
                          ],
                        },
                        e.diameter,
                      ),
                    ),
                  }),
                ],
              }),
              (0, z.jsxs)(`p`, {
                className: `compact-help`,
                children: [
                  `PCO1810, PCO1881 și 28/410 → 28mm`,
                  (0, z.jsx)(`br`, {}),
                  `BRC38 → 38mm · BRC48 → 48mm`,
                ],
              }),
              (0, z.jsx)(`p`, {
                className: `compact-help`,
                children: `La borcane, capacul rămâne inclus pentru toate categoriile; costul se completează în „Capace de borcane”.`,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
var ux = (e) => Fm(e.neck) + `:` + e.grams,
  dx = (e, t) =>
    Fm(e.neck).localeCompare(Fm(t.neck), `ro`, { numeric: !0 }) ||
    e.grams - t.grams;
function fx({
  state: e,
  edit: t,
  locked: n,
  advanced: r,
  context: i = {
    county: `vrancea`,
    segment: `distributor`,
    delivery: `exw`,
    quantity: 1e3,
  },
}) {
  let [a, o] = (0, _.useState)(`preforms`),
    [s, c] = (0, _.useState)(``),
    [l, u] = (0, _.useState)(`all`),
    [d, f] = (0, _.useState)(`all`),
    [p, m] = (0, _.useState)(`all`),
    [h, g] = (0, _.useState)(null),
    [v, y] = (0, _.useState)(e.suppliers[0]?.id),
    [b, x] = (0, _.useState)(null),
    [S, C] = (0, _.useState)(!1),
    [w, T] = (0, _.useState)(`PCO1810`),
    [E, D] = (0, _.useState)(null),
    [O, ee] = (0, _.useState)(null),
    [te, k] = (0, _.useState)(!1),
    [A, j] = (0, _.useState)(``),
    [M, N] = (0, _.useState)(``),
    [P, ne] = (0, _.useState)(``),
    [re, ie] = (0, _.useState)(null),
    ae = e.suppliers.find((e) => e.id === re),
    I = () => {
      (j(``), N(``), ne(``), k(!0));
    },
    L = () => {
      try {
        let n = gb();
        (Nm(structuredClone(e), n, A, M),
          t((e) => Nm(e, n, A, M)),
          k(!1),
          y(n),
          m(`all`),
          o(`suppliers`),
          F.success(
            `Furnizor adăugat. Completează tariful și selectează preformele pe care le oferă.`,
          ));
      } catch (e) {
        ne(e.message);
      }
    },
    oe = e.suppliers.filter((e) => p === `all` || e.id === p),
    se = e.preforms
      .filter(
        (e) =>
          (l === `all` || e.neck === l) &&
          (d === `all` || e.grams === Number(d)) &&
          `${e.neck} ${e.grams} ${String(e.grams).replace(`.`, `,`)} ${e.color} ${e.variant || ``}`
            .toLowerCase()
            .includes(s.toLowerCase()),
      )
      .sort(dx),
    ce = e.preforms.find((e) => e.id === h),
    le = e.caps.find((e) => e.id === b),
    ue = (n, r) => {
      if (
        ce &&
        [`neck`, `grams`].includes(n) &&
        e.preforms.some(
          (e) => e.id !== ce.id && ux(e) === ux({ ...ce, [n]: r }),
        )
      ) {
        F.error(
          `Există deja acest standard și gramaj. Adaugă furnizorul la rândul existent.`,
        );
        return;
      }
      t((e) => {
        let t = e.preforms.find((e) => e.id === h);
        t[n] = r;
        for (let t of e.products)
          t.preformId === h &&
            (n === `grams` && (t.grams = r),
            n === `neck` &&
              ((t.neck = r),
              (t.petGroupId &&=
                t.petGroupId +
                `-filet-` +
                String(r)
                  .replace(/[^a-z0-9]/gi, ``)
                  .slice(0, 15))),
            (t.reviewed = !1));
      });
    },
    de = ce
      ? e.preformOffers?.find(
          (e) => e.preformId === ce.id && e.supplierId === v,
        )
      : void 0,
    fe = (e, n) =>
      t((t) => {
        Mm(t, h, v)[e] = n;
      }),
    pe = (t) => {
      g(t);
      let n = e.preforms.find((e) => e.id === t),
        r = py(e, n),
        i = e.preformOffers?.filter((e) => e.preformId === t && e.active) || [];
      y(
        (r.manual ? n.preferredSupplierId : r.selected?.supplierId) ||
          i.find((e) => e.supplierId === p)?.supplierId ||
          i[0]?.supplierId ||
          e.suppliers[0]?.id,
      );
    },
    me = (e, t) => {
      (g(e), y(t));
    },
    he = (e, n) => {
      (t((t) => Hm(t, e, n, !1)),
        F.success(`Preforma a fost eliminată de la furnizor.`, {
          action: {
            label: `Anulează`,
            onClick: () =>
              t((t) => {
                Mm(t, e, n).active = !0;
              }),
          },
        }));
    };
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsx)(`div`, {
        className: `section-tabs`,
        children: (0, z.jsx)(ax, {
          value: a,
          onValueChange: o,
          children: (0, z.jsxs)(sx, {
            children: [
              (0, z.jsx)(cx, { value: `preforms`, children: `Tabel preforme` }),
              (0, z.jsx)(cx, {
                value: `suppliers`,
                children: `Furnizori & tarife`,
              }),
              (0, z.jsx)(cx, { value: `caps`, children: `Capace de borcane` }),
              (0, z.jsx)(cx, {
                value: `retail`,
                children: `Capace & mânere PF`,
              }),
            ],
          }),
        }),
      }),
      a === `preforms` &&
        (0, z.jsxs)(z.Fragment, {
          children: [
            (0, z.jsxs)(`div`, {
              className: `list-toolbar preform-filters`,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `search-input`,
                  children: [
                    (0, z.jsx)(ct, { size: 17 }),
                    (0, z.jsx)(Hy, {
                      "aria-label": `Caută preformă`,
                      placeholder: `Caută gramaj, filet, culoare…`,
                      value: s,
                      onChange: (e) => c(e.target.value),
                    }),
                  ],
                }),
                (0, z.jsx)(Z, {
                  label: `Standard preformă`,
                  value: l,
                  onChange: u,
                  options: [
                    { value: `all`, label: `Toate standardele` },
                    ...[...new Set(e.preforms.map((e) => e.neck))].map((e) => ({
                      value: e,
                      label: yh(e),
                    })),
                  ],
                }),
                (0, z.jsx)(Z, {
                  label: `Gramaj preformă`,
                  value: d,
                  onChange: f,
                  options: [
                    { value: `all`, label: `Toate gramajele` },
                    ...[...new Set(e.preforms.map((e) => e.grams))]
                      .sort((e, t) => e - t)
                      .map((e) => ({
                        value: String(e),
                        label: U(e, e % 1 ? 1 : 0) + ` g`,
                      })),
                  ],
                }),
                (0, z.jsx)(Z, {
                  label: `Furnizor afișat`,
                  value: p,
                  onChange: m,
                  options: [
                    { value: `all`, label: `Toți furnizorii` },
                    ...e.suppliers.map((e) => ({ value: e.id, label: Am(e) })),
                  ],
                }),
                (0, z.jsxs)(H, {
                  disabled: n,
                  variant: `outline`,
                  onClick: () => {
                    (T(l === `all` ? `PCO1810` : l),
                      D(d === `all` ? null : Number(d)),
                      C(!0));
                  },
                  children: [(0, z.jsx)(rt, {}), `Preformă`],
                }),
              ],
            }),
            (0, z.jsx)(`p`, {
              className: `common-rate-note`,
              children: `Selectează un standard pentru a introduce tariful lui sub fiecare furnizor. În „Tarife pe standard” alegi €/kg sau €/1.000 buc. Tabelul calculează €/1.000 buc.`,
            }),
            (0, z.jsxs)(`section`, {
              className: `panel matrix-panel`,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `panel-title`,
                  children: [
                    (0, z.jsxs)(`h2`, { children: [se.length, ` preforme`] }),
                    (0, z.jsx)(`span`, {
                      className: `muted`,
                      children: `€/1.000 buc · fără TVA`,
                    }),
                  ],
                }),
                (0, z.jsxs)(Mh, {
                  className: `stable-table supplier-matrix`,
                  style: { minWidth: 408 + oe.length * 124 },
                  children: [
                    (0, z.jsxs)(`colgroup`, {
                      children: [
                        (0, z.jsx)(`col`, { style: { width: 128 } }),
                        (0, z.jsx)(`col`, { style: { width: 60 } }),
                        oe.map((e) => (0, z.jsx)(`col`, {}, e.id)),
                        (0, z.jsx)(`col`, { style: { width: 220 } }),
                      ],
                    }),
                    (0, z.jsx)(Nh, {
                      children: (0, z.jsxs)(W, {
                        children: [
                          (0, z.jsxs)(G, {
                            className: `sticky-col`,
                            children: [
                              `Standard`,
                              (0, z.jsx)(`small`, { children: `Culoare` }),
                            ],
                          }),
                          (0, z.jsx)(G, {
                            className: `sticky-grams`,
                            children: `Gramaj`,
                          }),
                          oe.map((e) =>
                            (0, z.jsx)(
                              G,
                              {
                                children: (0, z.jsxs)(`div`, {
                                  className: `supplier-rate-head`,
                                  children: [
                                    (0, z.jsxs)(`strong`, {
                                      children: [
                                        Am(e),
                                        e.active === !1 ? ` · inactiv` : ``,
                                      ],
                                    }),
                                    (0, z.jsxs)(`div`, {
                                      className: `supplier-rate-input`,
                                      children: [
                                        (0, z.jsx)($, {
                                          unit:
                                            l !== `all` &&
                                            Lm(e, l) === `thousand`
                                              ? `€ / 1.000 buc`
                                              : `€ / kg`,
                                          label:
                                            `Tarif ` +
                                            (l === `all` ? `general` : l) +
                                            ` ` +
                                            Am(e),
                                          disabled: n || e.active === !1,
                                          value:
                                            l === `all` ? e.eurKg : Rm(e, l),
                                          placeholder: `De completat`,
                                          onChange: (n) =>
                                            t((t) =>
                                              l === `all`
                                                ? Vm(t, e.id, n)
                                                : zm(t, e.id, l, n),
                                            ),
                                        }),
                                        (0, z.jsx)(`small`, {
                                          children:
                                            l === `all` ? `Tarif general` : l,
                                        }),
                                      ],
                                    }),
                                    (0, z.jsx)(`button`, {
                                      className: `text-link`,
                                      onClick: () => ee(e.id),
                                      children: `Tarife pe standard`,
                                    }),
                                  ],
                                }),
                              },
                              e.id,
                            ),
                          ),
                          (0, z.jsxs)(G, {
                            className: `maximum-col`,
                            children: [
                              `Preferat la Focșani`,
                              (0, z.jsx)(`small`, {
                                children: `Transport inclus`,
                              }),
                            ],
                          }),
                        ],
                      }),
                    }),
                    (0, z.jsx)(Ph, {
                      children: se.map((r) => {
                        let i = py(e, r);
                        return (0, z.jsxs)(
                          W,
                          {
                            children: [
                              (0, z.jsx)(K, {
                                className: `sticky-col`,
                                children: (0, z.jsxs)(`button`, {
                                  className: `row-link`,
                                  "aria-label":
                                    `Configurează ` +
                                    yh(r.neck) +
                                    ` · ` +
                                    U(r.grams, r.grams % 1 ? 2 : 0) +
                                    ` g · ` +
                                    r.color,
                                  onClick: () => pe(r.id),
                                  children: [
                                    (0, z.jsx)(`b`, { children: yh(r.neck) }),
                                    (0, z.jsx)(`span`, { children: r.color }),
                                    (0, z.jsx)(je, { size: 14 }),
                                  ],
                                }),
                              }),
                              (0, z.jsx)(K, {
                                className: `sticky-grams`,
                                children: (0, z.jsxs)(`b`, {
                                  children: [
                                    U(r.grams, r.grams % 1 ? 2 : 0),
                                    ` `,
                                    (0, z.jsx)(`small`, { children: `g` }),
                                  ],
                                }),
                              }),
                              oe.map((a) => {
                                let o = e.preformOffers?.find(
                                    (e) =>
                                      e.preformId === r.id &&
                                      e.supplierId === a.id,
                                  ),
                                  s = null,
                                  c = !1;
                                try {
                                  let t = o?.active ? uy(e, r, o) : null;
                                  t && ((s = t.eur1000), (c = t.usesDefault));
                                } catch {}
                                let l =
                                  !!o &&
                                  !!i.selected &&
                                  i.selected.offerId === o.id;
                                return (0, z.jsx)(
                                  K,
                                  {
                                    className: l ? `chosen-price` : ``,
                                    children: o?.active
                                      ? (0, z.jsxs)(z.Fragment, {
                                          children: [
                                            (0, z.jsxs)(`div`, {
                                              className: `matrix-price`,
                                              children: [
                                                (0, z.jsx)(`button`, {
                                                  "aria-label":
                                                    `Detalii ` +
                                                    r.neck +
                                                    ` ` +
                                                    r.grams +
                                                    ` g ` +
                                                    r.color +
                                                    ` · ` +
                                                    Am(a),
                                                  onClick: () => me(r.id, a.id),
                                                  children:
                                                    s == null
                                                      ? (0, z.jsx)(`span`, {
                                                          className: `missing-link`,
                                                          children: `Lipsește tariful`,
                                                        })
                                                      : (0, z.jsxs)(`span`, {
                                                          className: `matrix-amount`,
                                                          children: [
                                                            (0, z.jsx)(`b`, {
                                                              children: U(s, 2),
                                                            }),
                                                            (0, z.jsx)(
                                                              `small`,
                                                              {
                                                                children: `€/1.000 buc`,
                                                              },
                                                            ),
                                                          ],
                                                        }),
                                                }),
                                                (0, z.jsx)(H, {
                                                  className: `remove-offer`,
                                                  size: `icon`,
                                                  variant: `ghost`,
                                                  disabled: n,
                                                  title: `Elimină de la acest furnizor`,
                                                  "aria-label":
                                                    `Elimină ` +
                                                    r.neck +
                                                    ` ` +
                                                    r.grams +
                                                    ` g ` +
                                                    r.color +
                                                    ` de la ` +
                                                    Am(a),
                                                  onClick: () => he(r.id, a.id),
                                                  children: (0, z.jsx)(ht, {
                                                    size: 14,
                                                  }),
                                                }),
                                              ],
                                            }),
                                            (l || (!c && s != null)) &&
                                              (0, z.jsx)(`small`, {
                                                className: `price-origin`,
                                                children: l
                                                  ? `Preferat`
                                                  : `Preț propriu`,
                                              }),
                                          ],
                                        })
                                      : (0, z.jsxs)(`button`, {
                                          className: `matrix-empty`,
                                          disabled: n || a.active === !1,
                                          title: `Adaugă preforma la acest furnizor`,
                                          "aria-label":
                                            `Adaugă ` +
                                            r.neck +
                                            ` ` +
                                            r.grams +
                                            ` g ` +
                                            r.color +
                                            ` la ` +
                                            Am(a),
                                          onClick: () =>
                                            t((e) => Hm(e, r.id, a.id, !0)),
                                          children: [
                                            (0, z.jsx)(rt, { size: 13 }),
                                            `Nu oferă`,
                                          ],
                                        }),
                                  },
                                  a.id,
                                );
                              }),
                              (0, z.jsx)(K, {
                                className: `maximum-col`,
                                children: (0, z.jsx)(Zb, {
                                  state: e,
                                  edit: t,
                                  locked: n,
                                  preform: r,
                                  result: i,
                                  onDetails: me,
                                }),
                              }),
                            ],
                          },
                          r.id,
                        );
                      }),
                    }),
                  ],
                }),
                (0, z.jsxs)(`details`, {
                  className: `table-foot matrix-help`,
                  children: [
                    (0, z.jsx)(`summary`, {
                      children: `Cum se alege preforma și ce includ prețurile`,
                    }),
                    (0, z.jsx)(`p`, {
                      children: `În „Preferat la Focșani” alegi automat costul maxim sau manual furnizorul folosit în calcule. Preferatul include transportul; tarifele din coloanele furnizorilor nu includ transportul. Coșul elimină doar asocierea cu furnizorul. „+” o adaugă din nou.`,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      a === `suppliers` &&
        (0, z.jsxs)(z.Fragment, {
          children: [
            (0, z.jsxs)(`div`, {
              className: `list-toolbar`,
              children: [
                (0, z.jsx)(`p`, {
                  className: `muted`,
                  children: `Tarif general și tarife separate pe standard. Modifici un standard fără să schimbi celelalte prețuri.`,
                }),
                (0, z.jsxs)(H, {
                  disabled: n,
                  onClick: I,
                  children: [(0, z.jsx)(rt, {}), `Adaugă furnizor`],
                }),
              ],
            }),
            (0, z.jsx)(`section`, {
              className: `panel`,
              children: (0, z.jsxs)(Mh, {
                className: `stable-table supplier-list`,
                children: [
                  (0, z.jsx)(Nh, {
                    children: (0, z.jsxs)(W, {
                      children: [
                        (0, z.jsx)(G, { children: `Furnizor` }),
                        (0, z.jsx)(G, { children: `Tarif general` }),
                        (0, z.jsx)(G, {
                          children: `Transport până la Focșani`,
                        }),
                        (0, z.jsx)(G, { children: `Cost / cursă` }),
                        (0, z.jsx)(G, { children: `Monedă` }),
                        (0, z.jsx)(G, { children: `Preforme` }),
                        (0, z.jsx)(G, {
                          children: (0, z.jsx)(`span`, {
                            className: `sr-only`,
                            children: `Acțiuni furnizor`,
                          }),
                        }),
                      ],
                    }),
                  }),
                  (0, z.jsxs)(Ph, {
                    children: [
                      e.suppliers.length === 0 &&
                        (0, z.jsx)(W, {
                          children: (0, z.jsx)(K, {
                            colSpan: 7,
                            children: `Nu există furnizori. Folosește „Adaugă furnizor” pentru a începe.`,
                          }),
                        }),
                      e.suppliers.map((i) => {
                        let a = (e, n) =>
                          t((t) => {
                            t.suppliers.find((e) => e.id === i.id)[e] = n;
                          });
                        return (0, z.jsxs)(
                          W,
                          {
                            children: [
                              (0, z.jsxs)(K, {
                                children: [
                                  (0, z.jsx)(Hy, {
                                    "aria-label": `Denumire furnizor`,
                                    disabled: n,
                                    value: i.name,
                                    onBlur: () => {
                                      let e = Am(i);
                                      e !== i.name && a(`name`, e);
                                    },
                                    onChange: (e) => a(`name`, e.target.value),
                                  }),
                                  r &&
                                    (0, z.jsx)($y, {
                                      disabled: n,
                                      checked: i.active !== !1,
                                      onChange: (e) => a(`active`, e),
                                      children: `Activ`,
                                    }),
                                ],
                              }),
                              (0, z.jsxs)(K, {
                                children: [
                                  (0, z.jsx)($, {
                                    unit: `€ / kg`,
                                    label: `Tarif general ` + i.name,
                                    disabled: n,
                                    value: i.eurKg,
                                    onChange: (e) => t((t) => Vm(t, i.id, e)),
                                  }),
                                  (0, z.jsxs)(`button`, {
                                    className: `text-link`,
                                    "aria-label": `Tarife pe standard ` + Am(i),
                                    onClick: () => ee(i.id),
                                    children: [
                                      `Pe standard (`,
                                      Object.keys(i.standardRates || {}).length,
                                      `)`,
                                    ],
                                  }),
                                ],
                              }),
                              (0, z.jsxs)(K, {
                                children: [
                                  (0, z.jsx)(Z, {
                                    label: `Transport ` + i.name,
                                    disabled: n,
                                    value: km(i),
                                    onChange: (e) => a(`freightMode`, e),
                                    options: [
                                      {
                                        value: `unknown`,
                                        label: `De precizat`,
                                      },
                                      {
                                        value: `included`,
                                        label: `Inclus în preț`,
                                      },
                                      {
                                        value: `shipment`,
                                        label: `Separat · camion omogen`,
                                      },
                                    ],
                                  }),
                                  km(i) === `shipment` &&
                                    (0, z.jsx)(`small`, {
                                      className: `cell-small`,
                                      children: `26 poziții · 52 octabine mari / 104 mici`,
                                    }),
                                ],
                              }),
                              (0, z.jsx)(K, {
                                children:
                                  km(i) === `shipment`
                                    ? (0, z.jsx)($, {
                                        unit:
                                          (i.freightCurrency === `RON`
                                            ? `lei`
                                            : `€`) + ` / cursă`,
                                        disabled: n,
                                        value: i.freight,
                                        onChange: (e) => a(`freight`, e),
                                      })
                                    : (0, z.jsx)(`span`, {
                                        className: `muted`,
                                        children:
                                          km(i) === `included` ? `Inclus` : `—`,
                                      }),
                              }),
                              (0, z.jsx)(K, {
                                children: (0, z.jsx)(Z, {
                                  disabled: n || km(i) !== `shipment`,
                                  value: i.freightCurrency || `EUR`,
                                  onChange: (e) => a(`freightCurrency`, e),
                                  options: [
                                    { value: `EUR`, label: `Euro` },
                                    { value: `RON`, label: `Lei` },
                                  ],
                                }),
                              }),
                              (0, z.jsx)(K, {
                                children: (0, z.jsxs)(`button`, {
                                  className: `text-link`,
                                  onClick: () => {
                                    (m(i.id), o(`preforms`));
                                  },
                                  children: [
                                    e.preformOffers?.filter(
                                      (e) => e.supplierId === i.id && e.active,
                                    ).length || 0,
                                    ` preforme →`,
                                  ],
                                }),
                              }),
                              (0, z.jsx)(K, {
                                children: (0, z.jsx)(H, {
                                  variant: `ghost`,
                                  size: `icon`,
                                  disabled: n,
                                  "aria-label": `Șterge furnizorul ` + Am(i),
                                  title: `Șterge furnizorul`,
                                  onClick: () => ie(i.id),
                                  children: (0, z.jsx)(ht, { size: 16 }),
                                }),
                              }),
                            ],
                          },
                          i.id,
                        );
                      }),
                    ],
                  }),
                ],
              }),
            }),
            (0, z.jsx)(`div`, {
              className: `subtle-note`,
              children: `Pentru un lot parțial, mixt sau un transport diferit pe o anumită preformă, deschizi preforma și alegi „Alt transport”.`,
            }),
          ],
        }),
      a === `retail` && (0, z.jsx)(lx, { state: e, edit: t, locked: n }),
      a === `caps` &&
        (0, z.jsxs)(`section`, {
          className: `panel`,
          children: [
            (0, z.jsxs)(`div`, {
              className: `panel-title`,
              children: [
                (0, z.jsxs)(`div`, {
                  children: [
                    (0, z.jsx)(`h2`, {
                      children: `Capace incluse în prețul borcanelor`,
                    }),
                    (0, z.jsx)(`p`, {
                      className: `muted`,
                      children: `Un capac la un borcan bun, pentru toate categoriile de clienți.`,
                    }),
                  ],
                }),
                (0, z.jsxs)(H, {
                  disabled: n,
                  variant: `outline`,
                  onClick: () => {
                    let e = gb();
                    (t((t) =>
                      t.caps.push({
                        id: e,
                        name: `Capac nou`,
                        grams: 28,
                        unitPrice: null,
                        currency: `EUR`,
                        freightMode: `unknown`,
                        unitsPerBox: 170,
                        boxesPerPallet: 30,
                        palletsPerShipment: 26,
                        stackLevels: 1,
                        freight: null,
                        freightCurrency: `EUR`,
                      }),
                    ),
                      x(e));
                  },
                  children: [(0, z.jsx)(rt, {}), `Capac`],
                }),
              ],
            }),
            (0, z.jsxs)(Mh, {
              className: `stable-table cap-table`,
              children: [
                (0, z.jsx)(Nh, {
                  children: (0, z.jsxs)(W, {
                    children: [
                      (0, z.jsx)(G, { children: `Capac` }),
                      (0, z.jsx)(G, { children: `Achiziție / bucată` }),
                      (0, z.jsx)(G, { children: `Monedă` }),
                      (0, z.jsx)(G, { children: `Bucăți / palet` }),
                      (0, z.jsx)(G, { children: `Transport / bucată` }),
                      (0, z.jsx)(G, { children: `Cost complet / bucată` }),
                      (0, z.jsx)(G, {}),
                    ],
                  }),
                }),
                (0, z.jsx)(Ph, {
                  children: e.caps.map((r) => {
                    let i, a;
                    try {
                      i = _h(cy(e, r.id), 6);
                    } catch {
                      i = `De completat`;
                    }
                    try {
                      a = _h(oy(e, r), 6);
                    } catch {
                      a = `De completat`;
                    }
                    return (0, z.jsxs)(
                      W,
                      {
                        children: [
                          (0, z.jsxs)(K, {
                            children: [
                              (0, z.jsx)(`b`, { children: r.name }),
                              (0, z.jsxs)(`small`, {
                                className: `cell-small`,
                                children: [r.grams, ` g · fără stivuire`],
                              }),
                            ],
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)($, {
                              unit:
                                (r.currency === `EUR` ? `€` : `lei`) + ` / buc`,
                              disabled: n,
                              value: r.unitPrice,
                              onChange: (e) =>
                                t((t) => {
                                  t.caps.find((e) => e.id === r.id).unitPrice =
                                    e;
                                }),
                            }),
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)(Z, {
                              disabled: n,
                              value: r.currency,
                              onChange: (e) =>
                                t((t) => {
                                  t.caps.find((e) => e.id === r.id).currency =
                                    e;
                                }),
                              options: [
                                { value: `EUR`, label: `Euro` },
                                { value: `RON`, label: `Lei` },
                              ],
                            }),
                          }),
                          (0, z.jsx)(K, {
                            children: U(
                              (r.unitsPerBox || 0) * (r.boxesPerPallet || 0),
                              0,
                            ),
                          }),
                          (0, z.jsx)(K, { children: a }),
                          (0, z.jsxs)(K, {
                            children: [
                              (0, z.jsx)(`b`, { children: i }),
                              (0, z.jsx)(`small`, {
                                className: `cell-small`,
                                children: `La Focșani · fără TVA`,
                              }),
                            ],
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)(H, {
                              variant: `outline`,
                              size: `sm`,
                              onClick: () => x(r.id),
                              children: `Baxare & transport`,
                            }),
                          }),
                        ],
                      },
                      r.id,
                    );
                  }),
                }),
              ],
            }),
          ],
        }),
      (0, z.jsx)(bm, {
        open: !!ce,
        onOpenChange: (e) => !e && g(null),
        children: (0, z.jsxs)(Cm, {
          className: `admin-dialog wide-dialog preform-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, {
                  children: ce
                    ? yh(ce.neck) + ` · ` + U(ce.grams) + ` g · ` + ce.color
                    : `Preformă`,
                }),
                (0, z.jsx)(Dm, {
                  children: `Un singur produs pentru standard și gramaj. Baxarea, tariful și transportul se completează pe furnizor.`,
                }),
              ],
            }),
            ce &&
              (0, z.jsxs)(z.Fragment, {
                children: [
                  (0, z.jsxs)(`div`, {
                    className: `form-grid three`,
                    children: [
                      (0, z.jsx)(Q, {
                        label: `Standard`,
                        children: (0, z.jsx)(Hy, {
                          "aria-label": `Standard preformă`,
                          disabled: n,
                          value: vh(ce.neck),
                          onChange: (e) => ue(`neck`, e.target.value),
                        }),
                      }),
                      (0, z.jsx)(Q, {
                        label: `Gramaj`,
                        children: (0, z.jsx)($, {
                          unit: `g`,
                          label: `Gramaj preformă`,
                          disabled: n,
                          value: ce.grams,
                          onChange: (e) => ue(`grams`, e ?? 0),
                        }),
                      }),
                      (0, z.jsx)(Q, {
                        label: `Culoare`,
                        children: (0, z.jsx)(Hy, {
                          disabled: n,
                          value: ce.color,
                          onChange: (e) => ue(`color`, e.target.value),
                        }),
                      }),
                    ],
                  }),
                  (0, z.jsxs)(`section`, {
                    className: `preference-detail`,
                    children: [
                      (0, z.jsxs)(`div`, {
                        children: [
                          (0, z.jsx)(`h3`, { children: `Preferat la Focșani` }),
                          (0, z.jsx)(`p`, {
                            children: `Furnizorul folosit pentru toate produsele din această preformă, în revizia curentă.`,
                          }),
                        ],
                      }),
                      (0, z.jsx)(Zb, {
                        state: e,
                        edit: t,
                        locked: n,
                        preform: ce,
                        onDetails: me,
                      }),
                    ],
                  }),
                  (0, z.jsx)(`hr`, {}),
                  e.suppliers.length
                    ? (0, z.jsxs)(z.Fragment, {
                        children: [
                          (0, z.jsx)(Q, {
                            label: `Oferta furnizorului`,
                            children: (0, z.jsx)(Z, {
                              value: v,
                              onChange: y,
                              options: e.suppliers.map((e) => ({
                                value: e.id,
                                label: Am(e),
                              })),
                            }),
                          }),
                          (0, z.jsx)($y, {
                            disabled: n,
                            checked: de?.active === !0,
                            onChange: (e) => fe(`active`, e),
                            children: `Acest furnizor oferă preforma`,
                          }),
                          de?.active &&
                            (0, z.jsx)(
                              nx,
                              {
                                state: e,
                                edit: t,
                                locked: n,
                                preform: ce,
                                offer: de,
                              },
                              de.id,
                            ),
                        ],
                      })
                    : (0, z.jsx)(H, {
                        disabled: n,
                        onClick: () => {
                          (g(null), I());
                        },
                        children: `Adaugă primul furnizor`,
                      }),
                  (0, z.jsx)(H, {
                    onClick: () => g(null),
                    children: `Gata · înapoi la tabel`,
                  }),
                ],
              }),
          ],
        }),
      }),
      (0, z.jsx)(bm, {
        open: !!le,
        onOpenChange: (e) => !e && x(null),
        children: (0, z.jsxs)(Cm, {
          className: `admin-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, { children: `Baxare și transport capace` }),
                (0, z.jsx)(Dm, {
                  children: `Paleții cu cutii de capace nu se suprapun: cel mult 26 pe camion.`,
                }),
              ],
            }),
            le &&
              (0, z.jsxs)(z.Fragment, {
                children: [
                  (0, z.jsx)(Q, {
                    label: `Denumire capac`,
                    children: (0, z.jsx)(Hy, {
                      disabled: n,
                      value: le.name,
                      onChange: (e) =>
                        t((t) => {
                          t.caps.find((e) => e.id === le.id).name =
                            e.target.value;
                        }),
                    }),
                  }),
                  (0, z.jsx)(tx, { cap: le }),
                  (0, z.jsx)(eb, {
                    cap: !0,
                    p: le,
                    locked: n,
                    up: (e, n) =>
                      t((t) => {
                        t.caps.find((e) => e.id === le.id)[e] = n;
                      }),
                  }),
                  (0, z.jsx)(ix, { state: e, cap: le, context: i }),
                  (0, z.jsx)(H, { onClick: () => x(null), children: `Gata` }),
                ],
              }),
          ],
        }),
      }),
      (0, z.jsx)(bm, {
        open: S,
        onOpenChange: C,
        children: (0, z.jsxs)(Cm, {
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, { children: `Adaugă preformă` }),
                (0, z.jsx)(Dm, {
                  children: `O singură preformă pentru fiecare standard și gramaj. Furnizorii se adaugă apoi pe același rând.`,
                }),
              ],
            }),
            (0, z.jsx)(Q, {
              label: `Standard`,
              children: (0, z.jsx)(Hy, {
                "aria-label": `Standard nou`,
                value: w,
                onChange: (e) => T(e.target.value),
              }),
            }),
            (0, z.jsx)(Q, {
              label: `Gramaj`,
              children: (0, z.jsx)($, {
                label: `Gramaj nou`,
                unit: `g`,
                value: E,
                onChange: D,
              }),
            }),
            (0, z.jsx)(H, {
              disabled: n || !w.trim() || !E || E <= 0,
              onClick: () => {
                let n = w
                    .replace(/\s+/g, ``)
                    .toUpperCase()
                    .replace(/MM$/, `mm`),
                  r = E,
                  i = e.preforms.find(
                    (e) => ux(e) === ux({ neck: n, grams: r }),
                  );
                if (i) {
                  (C(!1),
                    pe(i.id),
                    F.info(
                      `Preforma există deja. Adaugă furnizorul în acest rând.`,
                    ));
                  return;
                }
                let a = gb();
                (t((e) =>
                  e.preforms.push({
                    id: a,
                    neck: n,
                    grams: r,
                    color: `Nespecificată`,
                    supplierId: null,
                    eurKg: null,
                    octabinSize: wv(n),
                    freightMode: `unknown`,
                    unitsPerBox: null,
                    boxesPerPallet: 1,
                    palletsPerShipment: 52,
                    stackLevels: 2,
                    freight: null,
                    freightCurrency: `EUR`,
                  }),
                ),
                  C(!1),
                  g(a));
              },
              children: `Adaugă în catalog`,
            }),
          ],
        }),
      }),
      (0, z.jsx)(bm, {
        open: te,
        onOpenChange: k,
        children: (0, z.jsxs)(Cm, {
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, { children: `Adaugă furnizor` }),
                (0, z.jsx)(Dm, {
                  children: `Completezi o singură dată tariful și transportul, apoi alegi preformele disponibile în tabel.`,
                }),
              ],
            }),
            (0, z.jsxs)(`form`, {
              onSubmit: (e) => {
                (e.preventDefault(), n || L());
              },
              className: `supplier-form`,
              children: [
                (0, z.jsx)(Q, {
                  label: `Denumire furnizor nou`,
                  children: (0, z.jsx)(Hy, {
                    autoFocus: !0,
                    required: !0,
                    maxLength: 250,
                    value: A,
                    onChange: (e) => j(e.target.value),
                  }),
                }),
                (0, z.jsx)(Q, {
                  label: `Țara (opțional)`,
                  children: (0, z.jsx)(Hy, {
                    maxLength: 250,
                    value: M,
                    onChange: (e) => N(e.target.value),
                  }),
                }),
                P &&
                  (0, z.jsx)(`p`, {
                    className: `error-banner`,
                    role: `alert`,
                    children: P,
                  }),
                (0, z.jsxs)(`div`, {
                  className: `row-actions`,
                  children: [
                    (0, z.jsx)(H, {
                      type: `button`,
                      variant: `outline`,
                      onClick: () => k(!1),
                      children: `Renunță`,
                    }),
                    (0, z.jsx)(H, {
                      type: `submit`,
                      disabled: n || !A.trim(),
                      children: `Adaugă furnizorul`,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
      (0, z.jsx)(bm, {
        open: !!ae,
        onOpenChange: (e) => !e && ie(null),
        children: (0, z.jsxs)(Cm, {
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsxs)(Em, { children: [`Ștergi `, ae && Am(ae), `?`] }),
                (0, z.jsx)(Dm, {
                  children: `Furnizorul și ofertele lui se elimină din această revizie. Preformele și produsele rămân în catalog; selecția automată se recalculează din furnizorii rămași. Dacă era furnizorul preferat ales manual, alegi un înlocuitor înainte de ofertare.`,
                }),
              ],
            }),
            (0, z.jsxs)(`p`, {
              children: [
                e.preformOffers?.filter((e) => e.supplierId === re).length || 0,
                ` asocieri cu preforme vor fi eliminate. Produsele afectate vor necesita verificare. Edițiile publicate și ofertele emise se păstrează.`,
              ],
            }),
            (0, z.jsxs)(`div`, {
              className: `row-actions`,
              children: [
                (0, z.jsx)(H, {
                  variant: `outline`,
                  onClick: () => ie(null),
                  children: `Renunță`,
                }),
                (0, z.jsx)(H, {
                  variant: `destructive`,
                  disabled: n,
                  onClick: () => {
                    if (!re) return;
                    let n = re;
                    (t((e) => Pm(e, n)),
                      p === n && m(`all`),
                      v === n &&
                        y(e.suppliers.find((e) => e.id !== n)?.id || ``),
                      ie(null),
                      F.success(`Furnizor șters din revizia curentă.`));
                  },
                  children: `Șterge furnizorul`,
                }),
              ],
            }),
          ],
        }),
      }),
      (0, z.jsx)(rx, {
        state: e,
        edit: t,
        locked: n,
        supplierId: O,
        onClose: () => ee(null),
      }),
    ],
  });
}
function px({ state: e, edit: t, locked: n, family: r }) {
  let i = (e.quantityPolicies || []).filter((e) => e.family === r),
    a = w_(e),
    o = (e, n, r) =>
      t((t) => {
        let i = t.quantityPolicies.find((t) => t.id === e);
        i[n] = r;
      });
  return (0, z.jsxs)(`section`, {
    className: `panel quantity-policy-panel`,
    children: [
      (0, z.jsxs)(`div`, {
        className: `panel-title`,
        children: [
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsx)(`h2`, {
                children: `Adaosuri în funcție de cantitate`,
              }),
              (0, z.jsx)(`p`, {
                className: `muted`,
                children: `Cantitatea fiecărui produs din ofertă stabilește adaosul. Utilajul rămâne cel ales de tine.`,
              }),
            ],
          }),
          (0, z.jsxs)(H, {
            disabled: n,
            onClick: () =>
              t((e) => {
                ((e.quantityPolicies ??= []),
                  e.quantityPolicies.push({
                    id: gb(),
                    family: r,
                    unit: r === `film` ? `kg` : `buc`,
                    countyId: null,
                    minQuantity: 1,
                    maxQuantity: null,
                    rates: {},
                    active: !0,
                  }));
              }),
            children: [(0, z.jsx)(rt, { size: 16 }), `Adaugă prag`],
          }),
        ],
      }),
      (0, z.jsxs)(Mh, {
        className: `quantity-policy-table`,
        children: [
          (0, z.jsx)(Nh, {
            children: (0, z.jsxs)(W, {
              children: [
                (0, z.jsx)(G, { children: `Aplicare` }),
                (0, z.jsx)(G, { children: `De la, inclusiv` }),
                (0, z.jsx)(G, { children: `Până la, exclusiv` }),
                Object.values(hh).map((e) => (0, z.jsx)(G, { children: e }, e)),
                (0, z.jsx)(G, {}),
              ],
            }),
          }),
          (0, z.jsx)(Ph, {
            children: i.map((i) =>
              (0, z.jsxs)(
                W,
                {
                  children: [
                    (0, z.jsxs)(K, {
                      children: [
                        (0, z.jsx)(Z, {
                          label: `Județul pragului`,
                          disabled: n,
                          value: i.countyId || `all`,
                          onChange: (e) =>
                            o(i.id, `countyId`, e === `all` ? null : e),
                          options: [
                            { value: `all`, label: `Toate județele` },
                            ...e.counties.map((e) => ({
                              value: e.id,
                              label: e.name,
                            })),
                          ],
                        }),
                        (0, z.jsx)(Z, {
                          label: `Unitatea pragului`,
                          disabled: n,
                          value: i.unit,
                          onChange: (e) => o(i.id, `unit`, e),
                          options: (r === `pet` || r === `jars`
                            ? [`buc`]
                            : [`buc`, `kg`, `rolă`, `set`]
                          ).map((e) => ({ value: e, label: e })),
                        }),
                        (0, z.jsx)($y, {
                          disabled: n,
                          checked: i.active,
                          onChange: (e) => o(i.id, `active`, e),
                          children: `Activ`,
                        }),
                      ],
                    }),
                    (0, z.jsx)(K, {
                      children: (0, z.jsx)($, {
                        label: `Cantitate de la`,
                        unit: i.unit,
                        disabled: n,
                        value: i.minQuantity,
                        onChange: (e) => o(i.id, `minQuantity`, e ?? 0),
                      }),
                    }),
                    (0, z.jsx)(K, {
                      children: (0, z.jsx)($, {
                        label: `Cantitate până la`,
                        unit: i.unit,
                        disabled: n,
                        value: i.maxQuantity,
                        placeholder: `Fără limită`,
                        onChange: (e) => o(i.id, `maxQuantity`, e),
                      }),
                    }),
                    Object.entries(hh).map(([e, r]) =>
                      (0, z.jsx)(
                        K,
                        {
                          children: (0, z.jsx)($, {
                            label: `Adaos ` + r,
                            unit: `%`,
                            disabled: n,
                            value: i.rates[e],
                            percent: !0,
                            placeholder: `Preia`,
                            onChange: (n) =>
                              t((t) => {
                                let r = t.quantityPolicies.find(
                                  (e) => e.id === i.id,
                                );
                                n == null
                                  ? delete r.rates[e]
                                  : (r.rates[e] = n);
                              }),
                          }),
                        },
                        e,
                      ),
                    ),
                    (0, z.jsx)(K, {
                      children: (0, z.jsx)(H, {
                        size: `icon`,
                        variant: `ghost`,
                        disabled: n,
                        "aria-label": `Șterge pragul`,
                        onClick: () =>
                          t((e) => {
                            e.quantityPolicies = e.quantityPolicies?.filter(
                              (e) => e.id !== i.id,
                            );
                          }),
                        children: (0, z.jsx)(ht, { size: 16 }),
                      }),
                    }),
                  ],
                },
                i.id,
              ),
            ),
          }),
        ],
      }),
      !i.length &&
        (0, z.jsx)(`p`, {
          className: `panel-pad muted`,
          children: `Fără praguri. Se aplică adaosurile existente pe produs, județ și categorie de client.`,
        }),
      a.length > 0 &&
        (0, z.jsx)(`div`, {
          className: `warning-block`,
          children: a.map((e, t) => (0, z.jsx)(`p`, { children: e }, t)),
        }),
      (0, z.jsx)(`div`, {
        className: `table-foot`,
        children: `Un procent completat înlocuiește adaosul comercial pentru cantitatea respectivă. Județul ales are prioritate față de „Toate județele”. Gol = preia adaosul existent. 0% = adaos zero. Pentru conversii, pragul se aplică în unitatea de bază a produsului.`,
      }),
    ],
  });
}
var mx = Object.entries(hh);
function hx({ state: e, edit: t, locked: n, advanced: r }) {
  let [i, a] = (0, _.useState)(`pet`),
    [o, s] = (0, _.useState)(`counties`),
    [c, l] = (0, _.useState)(``),
    [u, d] = (0, _.useState)([]),
    [f, p] = (0, _.useState)({}),
    m = e.categories[i],
    h = e.counties.filter((e) =>
      e.name.toLocaleLowerCase(`ro`).includes(c.toLocaleLowerCase(`ro`)),
    ),
    g = e.products.filter(
      (e) =>
        e.family === i &&
        e.name.toLocaleLowerCase(`ro`).includes(c.toLocaleLowerCase(`ro`)),
    ),
    v = o === `products`,
    y = v ? g.map((e) => ({ ...e, name: Py(e) })) : h;
  function b(e) {
    (s(e), l(``), d([]), p({}));
  }
  function x() {
    (t((e) => {
      for (let t of u) {
        let n = v
          ? e.products.find((e) => e.id === t).markup
          : (e.policyOverrides[`${t}:${i}`] ??= {});
        for (let [r, i] of Object.entries(f))
          i != null &&
            ((n[r] = i),
            v &&
              (e.products.find((e) => e.id === t).markupOverridesQuantity =
                !0));
      }
    }),
      p({}));
  }
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsxs)(`div`, {
        className: `list-toolbar`,
        children: [
          (0, z.jsx)(Q, {
            label: `Familia de produse`,
            children: (0, z.jsx)(Z, {
              value: i,
              onChange: (e) => {
                (a(e), d([]), p({}));
              },
              options: Xy,
            }),
          }),
          (0, z.jsx)(`span`, {
            className: `subtle-note`,
            children: `Toate valorile sunt adaosuri procentuale. 0% este o valoare explicită.`,
          }),
        ],
      }),
      (0, z.jsx)(`div`, {
        className: `section-tabs`,
        children: (0, z.jsx)(ax, {
          value: o,
          onValueChange: b,
          children: (0, z.jsxs)(sx, {
            children: [
              (0, z.jsx)(cx, {
                value: `category`,
                children: `Categorii de clienți`,
              }),
              (0, z.jsx)(cx, { value: `counties`, children: `Județe` }),
              (0, z.jsx)(cx, {
                value: `products`,
                children: `Adaos pe produs`,
              }),
              (0, z.jsx)(cx, { value: `quantities`, children: `Cantități` }),
            ],
          }),
        }),
      }),
      (0, z.jsx)(`div`, {
        className: `info-note`,
        children: `Reprezentantul cumpără de la ELECTRIC la prețul calculat aici. Adaosul pe care îl aplică ulterior clientului său nu intră în prețul nostru.`,
      }),
      o === `quantities`
        ? (0, z.jsx)(px, { state: e, edit: t, locked: n, family: i })
        : (0, z.jsxs)(`section`, {
            className: `panel policy-panel`,
            children: [
              (0, z.jsxs)(`div`, {
                className: `panel-title`,
                children: [
                  (0, z.jsxs)(`div`, {
                    children: [
                      (0, z.jsx)(`h2`, {
                        children:
                          o === `category`
                            ? `Adaosurile de bază`
                            : v
                              ? `Adaosuri proprii produselor`
                              : `Adaosuri pe județe`,
                      }),
                      (0, z.jsx)(`p`, {
                        className: `muted`,
                        children:
                          o === `category`
                            ? `Alegi baza politicii pentru această familie.`
                            : v
                              ? `Un câmp gol preia politica familiei și a județului. O valoare completată are prioritate.`
                              : `Valorile moștenite sunt afișate direct. Completezi doar diferențele necesare pentru această familie.`,
                      }),
                    ],
                  }),
                  o !== `category` &&
                    (0, z.jsx)(Hy, {
                      className: `policy-search`,
                      "aria-label": `Caută în politici`,
                      placeholder: v
                        ? `Caută produs sau volum…`
                        : `Caută județ…`,
                      value: c,
                      onChange: (e) => l(e.target.value),
                    }),
                ],
              }),
              o === `category`
                ? (0, z.jsxs)(z.Fragment, {
                    children: [
                      (0, z.jsx)(`div`, {
                        className: `panel-pad`,
                        children: (0, z.jsx)(Q, {
                          label: `Adaosurile de bază provin din`,
                          children: (0, z.jsx)(Z, {
                            disabled: n,
                            value: m.rateSource,
                            onChange: (e) =>
                              t((t) => {
                                t.categories[i].rateSource = e;
                              }),
                            options: [
                              {
                                value: `county`,
                                label: `Politica inițială a fiecărui județ`,
                              },
                              {
                                value: `category`,
                                label: `Valorile comune acestei familii`,
                              },
                            ],
                          }),
                        }),
                      }),
                      (0, z.jsxs)(Mh, {
                        className: `stable-table policy-table category-policy`,
                        children: [
                          (0, z.jsx)(Nh, {
                            children: (0, z.jsxs)(W, {
                              children: [
                                (0, z.jsx)(G, {
                                  children: `Familia selectată`,
                                }),
                                mx.map(([e, t]) =>
                                  (0, z.jsx)(G, { children: t }, e),
                                ),
                              ],
                            }),
                          }),
                          (0, z.jsx)(Ph, {
                            children: (0, z.jsxs)(W, {
                              children: [
                                (0, z.jsxs)(K, {
                                  children: [
                                    (0, z.jsx)(`b`, {
                                      children: `Valori comune familiei`,
                                    }),
                                    (0, z.jsx)(`small`, {
                                      className: `cell-small`,
                                      children:
                                        m.rateSource === `county`
                                          ? `Disponibile dacă alegi baza pe familie`
                                          : `Baza activă pentru toate județele`,
                                    }),
                                  ],
                                }),
                                mx.map(([e, r]) =>
                                  (0, z.jsx)(
                                    K,
                                    {
                                      children: (0, z.jsx)($, {
                                        unit: `%`,
                                        label: r + ` pe familie`,
                                        disabled: n,
                                        percent: !0,
                                        value: m.rates[e],
                                        onChange: (n) =>
                                          t((t) => {
                                            t.categories[i].rates[e] = n;
                                          }),
                                      }),
                                    },
                                    e,
                                  ),
                                ),
                              ],
                            }),
                          }),
                        ],
                      }),
                    ],
                  })
                : (0, z.jsxs)(z.Fragment, {
                    children: [
                      (0, z.jsxs)(`div`, {
                        className: `bulk-policy`,
                        children: [
                          (0, z.jsx)($y, {
                            disabled: n,
                            checked:
                              y.length > 0 && y.every((e) => u.includes(e.id)),
                            onChange: (e) => d(e ? y.map((e) => e.id) : []),
                            children: `Selectează toate rezultatele`,
                          }),
                          (0, z.jsxs)(`span`, {
                            children: [u.length, ` selectate`],
                          }),
                        ],
                      }),
                      u.length > 0 &&
                        (0, z.jsxs)(`div`, {
                          className: `bulk-policy-inputs`,
                          children: [
                            (0, z.jsxs)(`p`, {
                              children: [
                                (0, z.jsx)(`b`, {
                                  children: `Aplică aceleași adaosuri selecției`,
                                }),
                                ` · Câmpurile goale nu schimbă nimic.`,
                              ],
                            }),
                            (0, z.jsx)(`div`, {
                              className: `bulk-rates`,
                              children: mx.map(([e, t]) =>
                                (0, z.jsx)(
                                  Q,
                                  {
                                    label: t,
                                    children: (0, z.jsx)($, {
                                      unit: `%`,
                                      disabled: n,
                                      percent: !0,
                                      value: f[e],
                                      onChange: (t) =>
                                        p((n) => ({ ...n, [e]: t })),
                                    }),
                                  },
                                  e,
                                ),
                              ),
                            }),
                            (0, z.jsxs)(`p`, {
                              className: `bulk-preview`,
                              children: [
                                `Se vor înlocui adaosurile completate mai sus pentru `,
                                u.length,
                                ` `,
                                v ? `produse` : `județe`,
                                ` din familia `,
                                Xy.find((e) => e.value === i)?.label,
                                `. Schimbările rămân în ciorna curentă până la salvare și activare.`,
                              ],
                            }),
                            (0, z.jsxs)(H, {
                              size: `sm`,
                              disabled:
                                n || !Object.values(f).some((e) => e != null),
                              onClick: x,
                              children: [
                                (0, z.jsx)(ke, { size: 16 }),
                                `Aplică celor `,
                                u.length,
                                ` poziții`,
                              ],
                            }),
                          ],
                        }),
                      (0, z.jsxs)(Mh, {
                        className: `stable-table policy-table`,
                        children: [
                          (0, z.jsx)(Nh, {
                            children: (0, z.jsxs)(W, {
                              children: [
                                (0, z.jsx)(G, {
                                  children: v ? `Produs` : `Județ`,
                                }),
                                mx.map(([e, t]) =>
                                  (0, z.jsx)(G, { children: t }, e),
                                ),
                                (0, z.jsx)(G, { children: `Resetează` }),
                              ],
                            }),
                          }),
                          (0, z.jsx)(Ph, {
                            children: y.map((r) => {
                              let a = v
                                  ? e.products.find((e) => e.id === r.id).markup
                                  : e.policyOverrides[`${r.id}:${i}`] || {},
                                o = v
                                  ? null
                                  : m.rateSource === `county`
                                    ? e.counties.find((e) => e.id === r.id)
                                        .rates
                                    : m.rates;
                              return (0, z.jsxs)(
                                W,
                                {
                                  children: [
                                    (0, z.jsxs)(K, {
                                      children: [
                                        (0, z.jsx)($y, {
                                          disabled: n,
                                          checked: u.includes(r.id),
                                          onChange: (e) =>
                                            d((t) =>
                                              e
                                                ? [...t, r.id]
                                                : t.filter((e) => e !== r.id),
                                            ),
                                          children: (0, z.jsx)(`b`, {
                                            children: r.name,
                                          }),
                                        }),
                                        (0, z.jsx)(`small`, {
                                          className: `cell-small`,
                                          children: Object.values(a).some(
                                            (e) => e != null,
                                          )
                                            ? v
                                              ? e.products.find(
                                                  (e) => e.id === r.id,
                                                ).markupOverridesQuantity
                                                ? `Prioritate: produs`
                                                : `Prioritate: praguri cantitative`
                                              : `Cu valori proprii`
                                            : v
                                              ? `Preia politica comercială`
                                              : `Valori moștenite`,
                                        }),
                                      ],
                                    }),
                                    mx.map(([e, s]) =>
                                      (0, z.jsx)(
                                        K,
                                        {
                                          className:
                                            a[e] == null ? `` : `own-rate`,
                                          children: (0, z.jsx)($, {
                                            unit: `%`,
                                            label: r.name + ` · ` + s,
                                            disabled: n,
                                            percent: !0,
                                            placeholder: v
                                              ? `Moștenit`
                                              : `De completat`,
                                            value: a[e] ?? o?.[e] ?? null,
                                            onChange: (n) =>
                                              t((t) => {
                                                let a = v
                                                  ? t.products.find(
                                                      (e) => e.id === r.id,
                                                    ).markup
                                                  : (t.policyOverrides[
                                                      `${r.id}:${i}`
                                                    ] ??= {});
                                                n == null
                                                  ? delete a[e]
                                                  : ((a[e] = n),
                                                    v &&
                                                      (t.products.find(
                                                        (e) => e.id === r.id,
                                                      ).markupOverridesQuantity =
                                                        !0));
                                              }),
                                          }),
                                        },
                                        e,
                                      ),
                                    ),
                                    (0, z.jsx)(K, {
                                      children: (0, z.jsx)(H, {
                                        title: `Revino la valorile moștenite`,
                                        "aria-label": `Resetează ` + r.name,
                                        disabled:
                                          n ||
                                          !Object.values(a).some(
                                            (e) => e != null,
                                          ),
                                        size: `icon`,
                                        variant: `ghost`,
                                        onClick: () =>
                                          t((e) => {
                                            v
                                              ? (e.products.find(
                                                  (e) => e.id === r.id,
                                                ).markup = {})
                                              : delete e.policyOverrides[
                                                  `${r.id}:${i}`
                                                ];
                                          }),
                                        children: (0, z.jsx)(ot, { size: 15 }),
                                      }),
                                    }),
                                  ],
                                },
                                r.id,
                              );
                            }),
                          }),
                        ],
                      }),
                      y.length === 0 &&
                        (0, z.jsx)(`p`, {
                          className: `panel-pad muted`,
                          children: `Niciun rezultat pentru căutarea curentă.`,
                        }),
                    ],
                  }),
              (0, z.jsx)(`div`, {
                className: `table-foot`,
                children: `Noile procente proprii au prioritate față de pragurile cantitative. Prioritatea valorilor existente se păstrează și poate fi schimbată în fișa produsului. Un câmp gol preia politica familiei și a județului. Câmpurile marcate cu roșu deschis sunt valori proprii.`,
              }),
            ],
          }),
      r &&
        (0, z.jsxs)(`section`, {
          className: `panel panel-pad advanced-box`,
          children: [
            (0, z.jsx)(`h3`, { children: `Mod avansat · aplicarea adaosului` }),
            (0, z.jsxs)(`div`, {
              className: `form-grid`,
              children: [
                (0, z.jsx)(Q, {
                  label: `Combinarea profitului cu adaosul comercial`,
                  children: (0, z.jsx)(Z, {
                    disabled: n,
                    value: m.rateMode,
                    onChange: (e) =>
                      t((t) => {
                        t.categories[i].rateMode = e;
                      }),
                    options: [
                      { value: `add`, label: `Aditiv · modelul inițial` },
                      {
                        value: `compound`,
                        label: `Succesiv · adaos peste baza cu profit`,
                      },
                    ],
                  }),
                }),
                (0, z.jsx)(Q, {
                  label: `Coeficient distribuție`,
                  children: (0, z.jsx)($, {
                    unit: `×`,
                    disabled: n,
                    value: m.distributionFactor,
                    onChange: (e) =>
                      t((t) => {
                        t.categories[i].distributionFactor = e ?? 0;
                      }),
                  }),
                }),
              ],
            }),
          ],
        }),
    ],
  });
}
function gx({ state: e, edit: t, locked: n }) {
  let [r, i] = (0, _.useState)(`pet`),
    [a, o] = (0, _.useState)(`tray`),
    s = e.transportPolicy;
  if (!s)
    return (0, z.jsxs)(`section`, {
      className: `panel panel-pad`,
      children: [
        (0, z.jsx)(`h2`, { children: `Transport` }),
        (0, z.jsx)(`p`, {
          children: `Tarifele acestei ediții sunt păstrate. Creează o revizie pentru configurarea separată Camion, TIR și Palex.`,
        }),
      ],
    });
  let c = (e.packagingCatalog?.rows ?? [])
      .filter((e) => e.family === r)
      .sort((e, t) => e.volumeMl - t.volumeMl),
    l = (t) => ({
      ...e.products.find(
        (e) => e.family === t.family && e.volumeMl === t.volumeMl,
      ),
      family: t.family,
      volumeMl: t.volumeMl,
      unit: `buc`,
    }),
    u = (e, n, r) =>
      t((t) => {
        let i = t.packagingCatalog.rows.find(
          (t) => t.family === e.family && t.volumeMl === e.volumeMl,
        );
        n === `pallexBagUnits`
          ? (i.pallexBagUnits = r)
          : ((i[n] ??= {}), (i[n][a] = r));
        for (let e of t.products)
          e.family === i.family &&
            e.volumeMl === i.volumeMl &&
            (e.reviewed = !1);
      }),
    d = (e, n) =>
      t((t) => {
        n != null && (t.config[e] = n);
      });
  return (0, z.jsxs)(`div`, {
    className: `freight-workspace`,
    children: [
      (0, z.jsxs)(`section`, {
        className: `panel freight-selectors`,
        children: [
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsx)(`b`, { children: `Capacități de transport` }),
              (0, z.jsx)(Z, {
                label: `Familia transportului`,
                value: r,
                onChange: (e) => i(e),
                options: Jv.map((e) => ({ value: e, label: gh[e] })),
              }),
            ],
          }),
          (0, z.jsx)(ax, {
            value: a,
            onValueChange: (e) => o(e),
            children: (0, z.jsx)(sx, {
              children: qv.map((e) =>
                (0, z.jsx)(cx, { value: e.value, children: e.label }, e.value),
              ),
            }),
          }),
        ],
      }),
      (0, z.jsx)(`div`, {
        className: `vehicle-tables`,
        children: [`truck`, `tir`].map((t) =>
          (0, z.jsxs)(
            `section`,
            {
              className: `panel vehicle-panel`,
              children: [
                (0, z.jsx)(`div`, {
                  className: `panel-title`,
                  children: (0, z.jsxs)(`h2`, {
                    children: [
                      (0, z.jsx)(_t, { size: 18 }),
                      t === `truck` ? `Camion` : `TIR`,
                    ],
                  }),
                }),
                (0, z.jsxs)(`div`, {
                  className: `vehicle-rates`,
                  children: [
                    (0, z.jsx)(Q, {
                      label: `Tarif transport`,
                      children: (0, z.jsx)($, {
                        label: t === `truck` ? `Tarif camion` : `Tarif TIR`,
                        unit: `lei / km`,
                        disabled: n,
                        value:
                          t === `truck` ? e.config.truckKm : e.config.tirKm,
                        onChange: (e) =>
                          d(t === `truck` ? `truckKm` : `tirKm`, e),
                      }),
                    }),
                    t === `truck`
                      ? (0, z.jsx)(Q, {
                          label: `Drum facturat`,
                          children: (0, z.jsx)(Z, {
                            label: `Drum camion`,
                            disabled: n,
                            value: String(e.config.truckReturn),
                            onChange: (e) => d(`truckReturn`, Number(e)),
                            options: [
                              { value: `1`, label: `Dus` },
                              { value: `2`, label: `Dus–întors` },
                              ...([1, 2].includes(e.config.truckReturn)
                                ? []
                                : [
                                    {
                                      value: String(e.config.truckReturn),
                                      label: `Setare existentă`,
                                    },
                                  ]),
                            ],
                          }),
                        })
                      : (0, z.jsxs)(`p`, {
                          children: [
                            `Capacitatea se preia automat din camion, la `,
                            U(e.config.tirCapacityFactor, 1),
                            ` ori. Poți introduce o capacitate proprie.`,
                          ],
                        }),
                  ],
                }),
                (0, z.jsx)(`div`, {
                  className: `vehicle-scroll`,
                  children: (0, z.jsxs)(Mh, {
                    children: [
                      (0, z.jsx)(Nh, {
                        children: (0, z.jsxs)(W, {
                          children: [
                            (0, z.jsx)(G, { children: `Volum` }),
                            (0, z.jsx)(G, { children: `Bucăți pe cursă` }),
                          ],
                        }),
                      }),
                      (0, z.jsx)(Ph, {
                        children: c.map((r) =>
                          (0, z.jsxs)(
                            W,
                            {
                              children: [
                                (0, z.jsx)(K, {
                                  children: (0, z.jsx)(`b`, {
                                    children: rv(r.volumeMl),
                                  }),
                                }),
                                (0, z.jsx)(K, {
                                  children: (0, z.jsxs)(`div`, {
                                    className: `capacity-edit`,
                                    children: [
                                      (0, z.jsx)($, {
                                        label:
                                          (t === `truck` ? `Camion` : `TIR`) +
                                          ` · ` +
                                          rv(r.volumeMl),
                                        unit: `buc / cursă`,
                                        disabled: n,
                                        value:
                                          t === `truck`
                                            ? sv(e, l(r), a)
                                            : cv(e, l(r), a),
                                        onChange: (e) =>
                                          u(
                                            r,
                                            t === `truck`
                                              ? `truckUnits`
                                              : `tirUnits`,
                                            e,
                                          ),
                                      }),
                                      t === `tir` &&
                                        r.tirUnits?.[a] != null &&
                                        (0, z.jsx)(H, {
                                          disabled: n,
                                          variant: `ghost`,
                                          size: `icon`,
                                          "aria-label":
                                            `Preia capacitatea TIR din camion · ` +
                                            rv(r.volumeMl),
                                          onClick: () => u(r, `tirUnits`, null),
                                          children: (0, z.jsx)(ot, {
                                            size: 13,
                                          }),
                                        }),
                                    ],
                                  }),
                                }),
                              ],
                            },
                            r.volumeMl,
                          ),
                        ),
                      }),
                    ],
                  }),
                }),
              ],
            },
            t,
          ),
        ),
      }),
      (0, z.jsxs)(`section`, {
        className: `panel palex-panel`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `panel-title`,
            children: [
              (0, z.jsxs)(`div`, {
                children: [
                  (0, z.jsxs)(`h2`, {
                    children: [
                      (0, z.jsx)(Qe, { size: 18 }),
                      `Palex · preț pe palet`,
                    ],
                  }),
                  (0, z.jsx)(`p`, {
                    children: `Tarif fix pe palet, independent de kilometri. Ofertele includ și paletul incomplet.`,
                  }),
                ],
              }),
              (0, z.jsx)($, {
                label: `Tarif Palex pe palet`,
                unit: `lei / palet`,
                disabled: n,
                value: s.pallexPrice,
                onChange: (e) =>
                  t((t) => {
                    e != null && (t.transportPolicy.pallexPrice = e);
                  }),
              }),
            ],
          }),
          (0, z.jsxs)(`details`, {
            className: `palex-bands`,
            children: [
              (0, z.jsx)(`summary`, {
                children: `Tăvițe standard pe palet · intervale de volum`,
              }),
              (0, z.jsx)(`div`, {
                className: `palex-band-grid`,
                children: s.pallexBands.map((e, r) =>
                  (0, z.jsxs)(
                    `div`,
                    {
                      children: [
                        (0, z.jsx)(Q, {
                          label:
                            e.maxVolumeMl == null
                              ? `Peste ` + rv(s.pallexBands[r - 1]?.maxVolumeMl)
                              : `Până la`,
                          children:
                            e.maxVolumeMl == null
                              ? (0, z.jsx)(`span`, {
                                  className: `last-band`,
                                  children: `Inclusiv 10 L și mai mult`,
                                })
                              : (0, z.jsx)(Qy, {
                                  label: `Limită interval Palex ` + (r + 1),
                                  disabled: n,
                                  value: e.maxVolumeMl,
                                  onChange: (e) =>
                                    t((t) => {
                                      e != null &&
                                        (t.transportPolicy.pallexBands[
                                          r
                                        ].maxVolumeMl = e);
                                    }),
                                }),
                        }),
                        (0, z.jsx)($, {
                          label: `Tăvițe / palet · interval ` + (r + 1),
                          unit: `tăvițe / palet`,
                          disabled: n,
                          value: e.trays,
                          onChange: (e) =>
                            t((t) => {
                              e != null &&
                                (t.transportPolicy.pallexBands[r].trays = e);
                            }),
                        }),
                      ],
                    },
                    r,
                  ),
                ),
              }),
            ],
          }),
          (0, z.jsx)(`div`, {
            className: `palex-summary`,
            children: s.pallexBands.map((e, t) =>
              (0, z.jsxs)(
                `span`,
                {
                  children: [
                    e.maxVolumeMl == null
                      ? `Peste ` + rv(s.pallexBands[t - 1]?.maxVolumeMl)
                      : `≤ ` + rv(e.maxVolumeMl),
                    `: `,
                    (0, z.jsxs)(`b`, {
                      children: [e.trays * (a === `mini` ? 3 : 1), ` tăvițe`],
                    }),
                  ],
                },
                t,
              ),
            ),
          }),
          (0, z.jsx)(`div`, {
            className: `vehicle-scroll palex-scroll`,
            children: (0, z.jsxs)(Mh, {
              children: [
                (0, z.jsx)(Nh, {
                  children: (0, z.jsxs)(W, {
                    children: [
                      (0, z.jsx)(G, { children: `Volum` }),
                      a !== `bag` &&
                        (0, z.jsxs)(z.Fragment, {
                          children: [
                            (0, z.jsx)(G, { children: `Bucăți / tăviță` }),
                            (0, z.jsx)(G, { children: `Tăvițe / palet` }),
                          ],
                        }),
                      (0, z.jsx)(G, { children: `Bucăți / palet` }),
                      (0, z.jsxs)(G, {
                        children: [
                          `Transport / bucată`,
                          (0, z.jsx)(`small`, { children: `palet complet` }),
                        ],
                      }),
                    ],
                  }),
                }),
                (0, z.jsx)(Ph, {
                  children: c.map((t) => {
                    let r = uv(e, l(t), a);
                    return (0, z.jsxs)(
                      W,
                      {
                        children: [
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)(`b`, {
                              children: rv(t.volumeMl),
                            }),
                          }),
                          a !== `bag` &&
                            (0, z.jsxs)(z.Fragment, {
                              children: [
                                (0, z.jsx)(K, {
                                  children:
                                    t[a] == null ? `—` : U(t[a], 0) + ` buc`,
                                }),
                                (0, z.jsx)(K, {
                                  children: (0, z.jsxs)(`div`, {
                                    className: `capacity-edit`,
                                    children: [
                                      (0, z.jsx)($, {
                                        label:
                                          `Palex tăvițe / palet · ` +
                                          rv(t.volumeMl),
                                        unit: `tăvițe`,
                                        disabled: n,
                                        value: lv(e, t, a),
                                        onChange: (e) => u(t, `pallexPacks`, e),
                                      }),
                                      t.pallexPacks?.[a] != null &&
                                        (0, z.jsx)(H, {
                                          disabled: n,
                                          variant: `ghost`,
                                          size: `icon`,
                                          "aria-label":
                                            `Preia intervalul Palex · ` +
                                            rv(t.volumeMl),
                                          onClick: () =>
                                            u(t, `pallexPacks`, null),
                                          children: (0, z.jsx)(ot, {
                                            size: 13,
                                          }),
                                        }),
                                    ],
                                  }),
                                }),
                              ],
                            }),
                          (0, z.jsx)(K, {
                            children:
                              a === `bag`
                                ? (0, z.jsx)($, {
                                    label:
                                      `Palex bucăți / palet · ` +
                                      rv(t.volumeMl),
                                    unit: `buc / palet`,
                                    disabled: n,
                                    value: r,
                                    onChange: (e) => u(t, `pallexBagUnits`, e),
                                  })
                                : r == null
                                  ? `—`
                                  : U(r, 0) + ` buc`,
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)(`b`, {
                              children:
                                r && r > 0
                                  ? U(s.pallexPrice / r, 4) + ` lei/buc`
                                  : `—`,
                            }),
                          }),
                        ],
                      },
                      t.volumeMl,
                    );
                  }),
                }),
              ],
            }),
          }),
          (0, z.jsx)(`p`, {
            className: `compact-help`,
            children:
              a === `bag`
                ? `La sac / husă introduci direct bucățile încărcate pe palet.`
                : `Tăvițele mini se preiau la 3 × numărul tăvițelor standard; poți corecta individual. Bucăți pe palet = tăvițe pe palet × bucăți pe tăviță. La ofertare, numărul de paleți se rotunjește în sus după cantitatea comandată; se repartizează și stretchul și costul paleților folosiți.`,
          }),
        ],
      }),
      (0, z.jsxs)(`details`, {
        className: `panel compact-details`,
        children: [
          (0, z.jsx)(`summary`, {
            children: `Distanțe pe județe · camion și TIR`,
          }),
          (0, z.jsx)(`div`, {
            className: `distance-grid panel-pad`,
            children: e.counties.map((e) =>
              (0, z.jsx)(
                Q,
                {
                  label: e.name,
                  children: (0, z.jsx)($, {
                    label: `Distanță ` + e.name,
                    unit: `km`,
                    disabled: n,
                    value: e.distance,
                    onChange: (n) =>
                      t((t) => {
                        n != null &&
                          (t.counties.find((t) => t.id === e.id).distance = n);
                      }),
                  }),
                },
                e.id,
              ),
            ),
          }),
        ],
      }),
    ],
  });
}
function _x(e, t, n) {
  let r = t.trim();
  if (!r || r.length > 250)
    throw Error(`Completează denumirea categoriei (maximum 250 caractere).`);
  if (
    e.machineCategories?.some(
      (e) =>
        e.id !== n &&
        e.name.toLocaleLowerCase(`ro`) === r.toLocaleLowerCase(`ro`),
    )
  )
    throw Error(`Există deja o categorie cu această denumire.`);
  return r;
}
function vx(e, t, n) {
  if (((e.machineCategories ??= []), e.machineCategories.length >= 100))
    throw Error(`Poți avea cel mult 100 de categorii.`);
  if (e.machineCategories.some((e) => e.id === t))
    throw Error(`Categoria există deja.`);
  e.machineCategories.push({ id: t, name: _x(e, n) });
}
function yx(e, t, n) {
  let r = e.machineCategories?.find((e) => e.id === t);
  if (!r) throw Error(`Categorie inexistentă.`);
  r.name = _x(e, n, t);
}
function bx(e, t, n) {
  if (n && !e.machineCategories?.some((e) => e.id === n))
    throw Error(`Categorie inexistentă.`);
  for (let r of e.machines || []) t.includes(r.id) && (r.categoryId = n);
}
function xx(e, t, n = null) {
  if (n === t) throw Error(`Alege o altă categorie.`);
  (bx(
    e,
    (e.machines || []).filter((e) => e.categoryId === t).map((e) => e.id),
    n,
  ),
    (e.machineCategories = e.machineCategories?.filter((e) => e.id !== t)));
}
function Sx({ state: e, edit: t, locked: n, open: r, onClose: i }) {
  let [a, o] = (0, _.useState)(null),
    [s, c] = (0, _.useState)(``),
    [l, u] = (0, _.useState)(null),
    [d, f] = (0, _.useState)(`none`),
    p = e.machineCategories || [],
    m = p.find((e) => e.id === l);
  function h() {
    try {
      let n = a === `new` ? gb() : a,
        r = (e) => (a === `new` ? vx(e, n, s) : yx(e, n, s));
      (r(structuredClone(e)), t(r), o(null), c(``));
    } catch (e) {
      F.error(e.message);
    }
  }
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsx)(bm, {
        open: r,
        onOpenChange: (e) => {
          e || (o(null), i());
        },
        children: (0, z.jsxs)(Cm, {
          className: `admin-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, { children: `Categorii de utilaje` }),
                (0, z.jsx)(Dm, {
                  children: `Organizează utilajele. Mutarea sau ștergerea unei categorii păstrează utilajele și alocările lor de producție.`,
                }),
              ],
            }),
            (0, z.jsx)(`div`, {
              className: `machine-category-list`,
              children: p.map((t) =>
                (0, z.jsxs)(
                  `div`,
                  {
                    className: `machine-category-row`,
                    children: [
                      (0, z.jsxs)(`div`, {
                        children: [
                          (0, z.jsx)(`b`, { children: t.name }),
                          (0, z.jsxs)(`small`, {
                            children: [
                              e.machines?.filter((e) => e.categoryId === t.id)
                                .length || 0,
                              ` utilaje`,
                            ],
                          }),
                        ],
                      }),
                      (0, z.jsx)(H, {
                        size: `icon`,
                        variant: `ghost`,
                        disabled: n,
                        "aria-label": `Redenumește ` + t.name,
                        onClick: () => {
                          (o(t.id), c(t.name));
                        },
                        children: (0, z.jsx)(tt, { size: 15 }),
                      }),
                      (0, z.jsx)(H, {
                        size: `icon`,
                        variant: `ghost`,
                        disabled: n,
                        "aria-label": `Șterge categoria ` + t.name,
                        onClick: () => {
                          (u(t.id), f(`none`));
                        },
                        children: (0, z.jsx)(ht, { size: 15 }),
                      }),
                    ],
                  },
                  t.id,
                ),
              ),
            }),
            a
              ? (0, z.jsxs)(`form`, {
                  className: `category-name-form`,
                  onSubmit: (e) => {
                    (e.preventDefault(), n || h());
                  },
                  children: [
                    (0, z.jsx)(Q, {
                      label:
                        a === `new`
                          ? `Denumirea categoriei noi`
                          : `Denumirea categoriei`,
                      children: (0, z.jsx)(Hy, {
                        autoFocus: !0,
                        required: !0,
                        maxLength: 250,
                        value: s,
                        onChange: (e) => c(e.target.value),
                      }),
                    }),
                    (0, z.jsx)(H, {
                      type: `submit`,
                      disabled: n || !s.trim(),
                      children: `Salvează categoria`,
                    }),
                    (0, z.jsx)(H, {
                      type: `button`,
                      variant: `ghost`,
                      onClick: () => o(null),
                      children: `Renunță`,
                    }),
                  ],
                })
              : (0, z.jsxs)(H, {
                  disabled: n,
                  variant: `outline`,
                  onClick: () => {
                    (o(`new`), c(``));
                  },
                  children: [(0, z.jsx)(rt, { size: 15 }), `Adaugă categorie`],
                }),
            (0, z.jsx)(H, { onClick: i, children: `Gata` }),
          ],
        }),
      }),
      (0, z.jsx)(bm, {
        open: !!m,
        onOpenChange: (e) => !e && u(null),
        children: (0, z.jsxs)(Cm, {
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsxs)(Em, {
                  children: [`Ștergi categoria „`, m?.name, `”?`],
                }),
                (0, z.jsx)(Dm, {
                  children: `Utilajele rămân în platformă. Alege unde le mutăm; produsele și regulile de fabricație se păstrează.`,
                }),
              ],
            }),
            (0, z.jsx)(Q, {
              label: `Mută utilajele în`,
              children: (0, z.jsx)(Z, {
                label: `Destinație utilaje`,
                value: d,
                onChange: f,
                options: [
                  { value: `none`, label: `Fără categorie` },
                  ...p
                    .filter((e) => e.id !== l)
                    .map((e) => ({ value: e.id, label: e.name })),
                ],
              }),
            }),
            (0, z.jsxs)(`div`, {
              className: `row-actions`,
              children: [
                (0, z.jsx)(H, {
                  variant: `outline`,
                  onClick: () => u(null),
                  children: `Renunță`,
                }),
                (0, z.jsx)(H, {
                  variant: `destructive`,
                  disabled: n,
                  onClick: () => {
                    m &&
                      (t((e) => xx(e, m.id, d === `none` ? null : d)),
                      a === m.id && o(null),
                      u(null));
                  },
                  children: `Șterge categoria`,
                }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
var Cx = {
  "pet-auto": `Suflare PET automată`,
  "pet-semi": `Suflare PET semiautomată`,
  "extrusion-blow": `Extrudare-suflare PE / PP`,
  injection: `Injecție`,
  "film-extrusion": `Extrudare folie`,
  "bag-making": `Sudare și rolare`,
  sleeve: `Etichetare sleeve`,
  utilities: `Utilități`,
  other: `Alte utilaje / grupe`,
};
function wx(e, t) {
  ((e.machines = (e.machines || []).filter((e) => e.id !== t)),
    (e.productionRules = e.productionRules?.filter((e) => e.machineId !== t)));
  for (let n of e.products)
    n.machineId === t && ((n.machineId = null), (n.reviewed = !1));
}
function Tx(e) {
  let t = (t) => {
    let n = e.map((e) => e[t]).filter((e) => e != null && Number.isFinite(e));
    return {
      value: n.length ? n.reduce((e, t) => e + t, 0) / n.length : null,
      count: n.length,
    };
  };
  return {
    count: e.length,
    energy: t(`energyKw`),
    installed: t(`installedKw`),
  };
}
function Ex({ state: e, edit: t, locked: n, go: r }) {
  let [i, a] = (0, _.useState)(!1),
    [o, s] = (0, _.useState)(null),
    [c, l] = (0, _.useState)(null),
    [u, d] = (0, _.useState)(`all`),
    [f, p] = (0, _.useState)(``),
    [m, h] = (0, _.useState)([]),
    g = (e) =>
      e
        .normalize(`NFD`)
        .replace(/[\u0300-\u036f]/g, ``)
        .toLowerCase(),
    v = e.machineCategories || [],
    y = [
      { value: `none`, label: `Fără categorie` },
      ...v.map((e) => ({ value: e.id, label: e.name })),
    ],
    b = u === `all` || u === `none` || v.some((e) => e.id === u) ? u : `all`,
    x = e.machines || [],
    S = x.filter(
      (e) =>
        (b === `all` || (e.categoryId || `none`) === b) &&
        g(
          [
            e.name,
            e.code,
            e.model,
            e.manufacturer,
            e.serialNumber,
            e.section,
            e.capabilities,
          ].join(` `),
        ).includes(g(f)),
    ),
    C = x.filter((e) => m.includes(e.id)),
    w = Tx(C),
    T = x.find((e) => e.id === o),
    E = x.find((e) => e.id === c),
    D = e.products.filter((e) => e.machineId === c),
    O = (e, n) =>
      t((t) => {
        let r = t.machines.find((e) => e.id === o);
        r[e] = n;
        for (let e of t.products) e.machineId === o && (e.reviewed = !1);
      });
  function ee(e, n, r) {
    t((t) => {
      t.machines.find((t) => t.id === e)[n] = r;
      for (let n of t.products) n.machineId === e && (n.reviewed = !1);
    });
  }
  function te() {
    let e = gb();
    (t((t) => {
      ((t.machines ??= []),
        t.machines.push({
          id: e,
          name: `Utilaj nou`,
          families: [],
          energyKw: null,
          operators: null,
          hourlyOutput: null,
          outputUnit: `buc`,
          active: !0,
          note: ``,
          process: `other`,
          categoryId: [`all`, `none`].includes(b) ? null : b,
        }));
    }),
      s(e));
  }
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsx)(`p`, {
        className: `subtle-note`,
        children: `Mașinile automate și semiautomate rămân în categoriile lor. Tu alegi utilajul și productivitatea în Produse.`,
      }),
      (0, z.jsxs)(`div`, {
        className: `machine-overview`,
        children: [
          (0, z.jsxs)(`span`, {
            children: [
              (0, z.jsx)(Be, { size: 18 }),
              (0, z.jsx)(`b`, { children: x.length }),
              ` utilaje și linii`,
            ],
          }),
          (0, z.jsxs)(`span`, {
            children: [x.filter((e) => e.active).length, ` active`],
          }),
          (0, z.jsxs)(`span`, {
            children: [x.filter((e) => !e.active).length, ` inactive`],
          }),
          (0, z.jsxs)(`span`, {
            children: [
              x.filter((e) => e.energyKw != null).length,
              ` cu consum completat`,
            ],
          }),
          (0, z.jsxs)(H, {
            variant: `outline`,
            size: `sm`,
            onClick: () => r?.(`costs`),
            children: [`Alocă produsele`, (0, z.jsx)(Ee, { size: 15 })],
          }),
        ],
      }),
      (0, z.jsxs)(`div`, {
        className: `machine-filters`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `machine-search`,
            children: [
              (0, z.jsx)(ct, { size: 16 }),
              (0, z.jsx)(Hy, {
                "aria-label": `Caută utilaje`,
                placeholder: `Cod, utilaj, model, producător…`,
                value: f,
                onChange: (e) => {
                  (p(e.target.value), h([]));
                },
              }),
            ],
          }),
          (0, z.jsx)(Z, {
            label: `Categoria utilajelor`,
            value: b,
            onChange: (e) => {
              (d(e), h([]));
            },
            options: [{ value: `all`, label: `Toate categoriile` }, ...y],
          }),
          (0, z.jsx)(H, {
            variant: `outline`,
            onClick: () => a(!0),
            children: `Categorii`,
          }),
          (0, z.jsxs)(H, {
            disabled: n,
            onClick: te,
            children: [(0, z.jsx)(rt, { size: 16 }), `Adaugă utilaj`],
          }),
        ],
      }),
      (0, z.jsx)(`div`, {
        className: `machine-help`,
        children: `Consumul necompletat a preluat puterea instalată; îl poți corecta oricând. Bifează utilajele pentru medie sau pentru a le muta împreună într-o categorie.`,
      }),
      C.length > 0 &&
        (0, z.jsxs)(`section`, {
          className: `machine-averages`,
          "aria-label": `Mediile utilajelor selectate`,
          children: [
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`span`, { children: `Selecție` }),
                (0, z.jsxs)(`strong`, { children: [C.length, ` utilaje`] }),
                (0, z.jsx)(`small`, {
                  children: `Media aritmetică, fără ponderare`,
                }),
              ],
            }),
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`span`, { children: `Consum mediu al selecției` }),
                (0, z.jsx)(`strong`, {
                  children:
                    w.energy.value == null
                      ? `De completat`
                      : U(w.energy.value, 2) + ` kW`,
                }),
                (0, z.jsxs)(`small`, {
                  children: [
                    w.energy.count,
                    ` din `,
                    C.length,
                    ` valori completate`,
                    w.energy.count < C.length ? ` · medie parțială` : ``,
                  ],
                }),
              ],
            }),
            (0, z.jsxs)(`div`, {
              children: [
                (0, z.jsx)(`span`, { children: `Putere instalată medie` }),
                (0, z.jsx)(`strong`, {
                  children:
                    w.installed.value == null
                      ? `—`
                      : U(w.installed.value, 2) + ` kW`,
                }),
                (0, z.jsxs)(`small`, {
                  children: [
                    w.installed.count,
                    ` din `,
                    C.length,
                    ` valori completate`,
                  ],
                }),
              ],
            }),
            (0, z.jsx)(Z, {
              label: `Mută utilajele selectate`,
              disabled: n,
              value: `choose`,
              onChange: (e) => {
                e !== `choose` && t((t) => bx(t, m, e === `none` ? null : e));
              },
              options: [{ value: `choose`, label: `Mută selecția în…` }, ...y],
            }),
            (0, z.jsx)(H, {
              variant: `ghost`,
              size: `sm`,
              onClick: () => h([]),
              children: `Deselectează`,
            }),
            (0, z.jsx)(`p`, {
              children: `1 kW mediu = 1 kWh într-o oră. Mediile sunt informative; prețurile folosesc consumul utilajului alocat.`,
            }),
          ],
        }),
      (0, z.jsxs)(`section`, {
        className: `panel`,
        children: [
          (0, z.jsxs)(Mh, {
            className: `stable-table inventory-table`,
            children: [
              (0, z.jsx)(Nh, {
                children: (0, z.jsxs)(W, {
                  children: [
                    (0, z.jsx)(G, {
                      children: (0, z.jsx)(jh, {
                        "aria-label": `Selectează utilajele afișate`,
                        checked:
                          S.length > 0 && S.every((e) => m.includes(e.id)),
                        onCheckedChange: (e) =>
                          h(e === !0 ? S.map((e) => e.id) : []),
                      }),
                    }),
                    (0, z.jsx)(G, { children: `Utilaj / model` }),
                    (0, z.jsx)(G, { children: `Putere instalată` }),
                    (0, z.jsx)(G, { children: `Consum mediu` }),
                    (0, z.jsx)(G, { children: `Operatori` }),
                    (0, z.jsx)(G, { children: `Producție bună` }),
                    (0, z.jsx)(G, { children: `Alocare producție` }),
                    (0, z.jsx)(G, { children: `Acțiuni` }),
                  ],
                }),
              }),
              (0, z.jsxs)(Ph, {
                children: [
                  S.map((r) => {
                    let i = e.products.filter(
                      (e) => e.machineId === r.id,
                    ).length;
                    (e.productionRules || []).filter(
                      (e) => e.machineId === r.id,
                    );
                    let a = r.categoryId || `none`;
                    return (0, z.jsxs)(
                      W,
                      {
                        "data-selected": m.includes(r.id),
                        children: [
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)(jh, {
                              "aria-label": `Selectează ` + (r.code || r.name),
                              checked: m.includes(r.id),
                              onCheckedChange: (e) =>
                                h((t) =>
                                  e === !0
                                    ? [...t, r.id]
                                    : t.filter((e) => e !== r.id),
                                ),
                            }),
                          }),
                          (0, z.jsxs)(K, {
                            children: [
                              (0, z.jsxs)(`button`, {
                                className: `row-link`,
                                onClick: () => s(r.id),
                                children: [
                                  (0, z.jsx)(`b`, { children: r.name }),
                                  (0, z.jsx)(`span`, {
                                    children:
                                      [r.manufacturer, r.model]
                                        .filter(Boolean)
                                        .join(` · `) ||
                                      Cx[r.process || `other`],
                                  }),
                                ],
                              }),
                              (0, z.jsx)(Z, {
                                label: `Categoria ` + (r.code || r.name),
                                disabled: n,
                                value: a,
                                onChange: (e) =>
                                  t((t) =>
                                    bx(t, [r.id], e === `none` ? null : e),
                                  ),
                                options: y,
                              }),
                              !r.active &&
                                (0, z.jsx)(`span`, {
                                  className: `chip`,
                                  children: `Inactiv`,
                                }),
                              !!r.warnings?.length &&
                                (0, z.jsx)(`small`, {
                                  className: `machine-warning`,
                                  children: `Date de verificat în detalii`,
                                }),
                            ],
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)(`b`, {
                              children:
                                r.installedKw == null
                                  ? `—`
                                  : U(
                                      r.installedKw,
                                      r.installedKw % 1 ? 1 : 0,
                                    ) + ` kW`,
                            }),
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)($, {
                              unit: `kW`,
                              placeholder: `—`,
                              label: `Consum ` + (r.code || r.name),
                              disabled: n,
                              value: r.energyKw,
                              onChange: (e) => ee(r.id, `energyKw`, e),
                            }),
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsx)($, {
                              unit: `pers.`,
                              placeholder: `—`,
                              label: `Operatori ` + (r.code || r.name),
                              disabled: n,
                              value: r.operators,
                              onChange: (e) => ee(r.id, `operators`, e),
                            }),
                          }),
                          (0, z.jsxs)(K, {
                            children: [
                              (0, z.jsx)($, {
                                unit: (r.outputUnit || `UM`) + ` / oră`,
                                placeholder: `—`,
                                label: `Producție pe oră ` + (r.code || r.name),
                                disabled: n || r.outputUnit === null,
                                value: r.hourlyOutput,
                                onChange: (e) => ee(r.id, `hourlyOutput`, e),
                              }),
                              r.outputUnit === null &&
                                (0, z.jsx)(`small`, {
                                  className: `cell-small`,
                                  children: `Alege unitatea`,
                                }),
                            ],
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsxs)(`b`, {
                              children: [i, ` produse alocate`],
                            }),
                          }),
                          (0, z.jsx)(K, {
                            children: (0, z.jsxs)(`div`, {
                              className: `machine-actions`,
                              children: [
                                (0, z.jsx)(H, {
                                  variant: `outline`,
                                  size: `sm`,
                                  onClick: () => s(r.id),
                                  children: `Detalii`,
                                }),
                                (0, z.jsxs)(H, {
                                  variant: `ghost`,
                                  size: `sm`,
                                  className: `machine-delete`,
                                  disabled: n,
                                  "aria-label": `Șterge ` + (r.code || r.name),
                                  onClick: () => l(r.id),
                                  children: [
                                    (0, z.jsx)(ht, { size: 14 }),
                                    `Șterge`,
                                  ],
                                }),
                              ],
                            }),
                          }),
                        ],
                      },
                      r.id,
                    );
                  }),
                  !S.length &&
                    (0, z.jsx)(W, {
                      children: (0, z.jsx)(K, {
                        colSpan: 8,
                        children: `Niciun utilaj pentru această selecție.`,
                      }),
                    }),
                ],
              }),
            ],
          }),
          (0, z.jsxs)(`div`, {
            className: `table-foot`,
            children: [
              S.length,
              ` utilaje afișate. Producția bună pe oră reprezintă cantitatea vandabilă, după rebuturi. O poți completa aici sau separat la produs.`,
            ],
          }),
        ],
      }),
      (0, z.jsx)(bm, {
        open: !!T,
        onOpenChange: (e) => !e && s(null),
        children: (0, z.jsxs)(Cm, {
          className: `admin-dialog machine-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, { children: T?.code || `Configurare utilaj` }),
                (0, z.jsx)(Dm, {
                  children: `Identificare, utilizare și parametrii folosiți la calculul prețurilor.`,
                }),
              ],
            }),
            T &&
              (0, z.jsxs)(z.Fragment, {
                children: [
                  (0, z.jsxs)(`div`, {
                    className: `form-grid`,
                    children: [
                      (0, z.jsx)(`div`, {
                        className: `span-2`,
                        children: (0, z.jsx)(Q, {
                          label: `Denumirea utilajului`,
                          children: (0, z.jsx)(Hy, {
                            disabled: n,
                            value: T.name,
                            onChange: (e) => O(`name`, e.target.value),
                          }),
                        }),
                      }),
                      (0, z.jsx)(Q, {
                        label: `Cod intern`,
                        children: (0, z.jsx)(Hy, {
                          disabled: n,
                          value: T.code || ``,
                          onChange: (e) => O(`code`, e.target.value),
                        }),
                      }),
                      (0, z.jsx)(Q, {
                        label: `Categorie`,
                        children: (0, z.jsx)(Z, {
                          disabled: n,
                          value: T.categoryId || `none`,
                          onChange: (e) =>
                            O(`categoryId`, e === `none` ? null : e),
                          options: y,
                        }),
                      }),
                      (0, z.jsx)(Q, {
                        label: `Operație de producție`,
                        children: (0, z.jsx)(Z, {
                          disabled: n,
                          value: T.process || `other`,
                          onChange: (e) => O(`process`, e),
                          options: Object.entries(Cx).map(([e, t]) => ({
                            value: e,
                            label: t,
                          })),
                        }),
                      }),
                      [
                        [`manufacturer`, `Producător`],
                        [`model`, `Model`],
                        [`serialNumber`, `Serie`],
                        [`section`, `Secție`],
                        [`location`, `Locație`],
                      ].map(([e, t]) =>
                        (0, z.jsx)(
                          Q,
                          {
                            label: t,
                            children: (0, z.jsx)(Hy, {
                              disabled: n,
                              value: T[e] || ``,
                              onChange: (t) => O(e, t.target.value),
                            }),
                          },
                          e,
                        ),
                      ),
                      (0, z.jsx)(Q, {
                        label: `An fabricație`,
                        children: (0, z.jsx)(Zy, {
                          disabled: n,
                          value: T.year,
                          onChange: (e) => O(`year`, e),
                        }),
                      }),
                      (0, z.jsx)(Q, {
                        label: `Cavități`,
                        children: (0, z.jsx)($, {
                          unit: `cavități`,
                          disabled: n,
                          value: T.cavities,
                          onChange: (e) => O(`cavities`, e),
                        }),
                      }),
                      (0, z.jsx)(Q, {
                        label: `Stații`,
                        children: (0, z.jsx)($, {
                          unit: `stații`,
                          disabled: n,
                          value: T.stations,
                          onChange: (e) => O(`stations`, e),
                        }),
                      }),
                    ],
                  }),
                  (0, z.jsx)(Q, {
                    label: `Ce poate produce / operații`,
                    children: (0, z.jsx)(nb, {
                      disabled: n,
                      value: T.capabilities || ``,
                      onChange: (e) => O(`capabilities`, e.target.value),
                    }),
                  }),
                  !!T.warnings?.length &&
                    (0, z.jsx)(`div`, {
                      className: `warning-block`,
                      children: T.warnings.map((e) =>
                        (0, z.jsx)(`p`, { children: e }, e),
                      ),
                    }),
                  (0, z.jsxs)(`section`, {
                    className: `machine-parameters`,
                    children: [
                      (0, z.jsx)(`h3`, { children: `Parametri pentru calcul` }),
                      (0, z.jsxs)(`div`, {
                        className: `form-grid`,
                        children: [
                          (0, z.jsx)(Q, {
                            label: `Putere instalată`,
                            hint: `Poți copia această valoare în consumul mediu`,
                            children: (0, z.jsx)($, {
                              unit: `kW`,
                              disabled: n,
                              value: T.installedKw,
                              onChange: (e) => O(`installedKw`, e),
                            }),
                          }),
                          (0, z.jsxs)(Q, {
                            label: `Consum mediu de lucru`,
                            hint: `Folosit în costul energiei`,
                            children: [
                              (0, z.jsx)($, {
                                unit: `kW`,
                                disabled: n,
                                value: T.energyKw,
                                onChange: (e) => O(`energyKw`, e),
                              }),
                              (0, z.jsx)(H, {
                                type: `button`,
                                variant: `ghost`,
                                size: `sm`,
                                disabled: n || T.installedKw == null,
                                onClick: () => O(`energyKw`, T.installedKw),
                                children: `Preia puterea instalată`,
                              }),
                            ],
                          }),
                          (0, z.jsx)(Q, {
                            label: `Operatori alocați`,
                            children: (0, z.jsx)($, {
                              unit: `pers.`,
                              disabled: n,
                              value: T.operators,
                              onChange: (e) => O(`operators`, e),
                            }),
                          }),
                          (0, z.jsx)(Q, {
                            label: `Unitate de producție`,
                            children: (0, z.jsx)(Z, {
                              disabled: n,
                              value: T.outputUnit ?? `none`,
                              onChange: (e) =>
                                O(`outputUnit`, e === `none` ? null : e),
                              options: [
                                { value: `none`, label: `Neconfigurată` },
                                ...[`buc`, `kg`, `rolă`, `set`].map((e) => ({
                                  value: e,
                                  label: e,
                                })),
                              ],
                            }),
                          }),
                          (0, z.jsx)(Q, {
                            label: `Producție bună / oră`,
                            hint: `Produsul poate avea productivitate proprie`,
                            children: (0, z.jsx)($, {
                              unit: (T.outputUnit || `UM`) + ` / oră`,
                              disabled: n || !T.outputUnit,
                              value: T.hourlyOutput,
                              onChange: (e) => O(`hourlyOutput`, e),
                            }),
                          }),
                        ],
                      }),
                    ],
                  }),
                  T.capacityNote &&
                    (0, z.jsxs)(`div`, {
                      className: `machine-source`,
                      children: [
                        (0, z.jsxs)(`b`, {
                          children: [
                            `Capacitate tehnică: `,
                            T.capacityNote,
                            ` `,
                            T.capacityUnit,
                          ],
                        }),
                        (0, z.jsx)(`p`, {
                          children: `Valoare de referință. Nu se transformă automat în productivitate pentru prețuri.`,
                        }),
                      ],
                    }),
                  (0, z.jsxs)(`section`, {
                    children: [
                      (0, z.jsx)(`h3`, {
                        children: `Familii de produse compatibile`,
                      }),
                      (0, z.jsx)(`div`, {
                        className: `check-grid`,
                        children: Xy.map((t) =>
                          (0, z.jsx)(
                            $y,
                            {
                              disabled:
                                n ||
                                e.products.some(
                                  (e) =>
                                    e.machineId === T.id &&
                                    e.family === t.value,
                                ),
                              checked: T.families.includes(t.value),
                              onChange: (e) =>
                                O(
                                  `families`,
                                  e
                                    ? [...T.families, t.value]
                                    : T.families.filter((e) => e !== t.value),
                                ),
                              children: t.label,
                            },
                            t.value,
                          ),
                        ),
                      }),
                      (0, z.jsx)(`p`, {
                        className: `muted`,
                        children: `Compatibilitatea permite alocarea din Produse. Utilitățile și operațiile auxiliare pot rămâne fără familie. Pentru eliminarea unei familii folosite, realocă întâi produsele.`,
                      }),
                    ],
                  }),
                  (0, z.jsx)(Q, {
                    label: `Observații`,
                    children: (0, z.jsx)(nb, {
                      disabled: n,
                      value: T.note,
                      onChange: (e) => O(`note`, e.target.value),
                    }),
                  }),
                  (0, z.jsx)($y, {
                    disabled: n,
                    checked: T.active,
                    onChange: (e) => O(`active`, e),
                    children: `Utilaj activ`,
                  }),
                  (0, z.jsxs)(`div`, {
                    className: `machine-detail-footer`,
                    children: [
                      (0, z.jsx)(`small`, {
                        children: `Modificările se salvează împreună cu revizia de politică.`,
                      }),
                      (0, z.jsx)(H, {
                        onClick: () => s(null),
                        children: `Gata`,
                      }),
                    ],
                  }),
                ],
              }),
          ],
        }),
      }),
      (0, z.jsx)(xh, {
        open: !!E,
        onOpenChange: (e) => !e && l(null),
        children: (0, z.jsxs)(wh, {
          children: [
            (0, z.jsxs)(Th, {
              children: [
                (0, z.jsxs)(Dh, { children: [`Ștergi `, E?.name, `?`] }),
                (0, z.jsxs)(Oh, {
                  children: [
                    D.length
                      ? `${D.length} produse vor rămâne fără utilaj și vor necesita realocare și verificare înainte de ofertare.`
                      : `Utilajul va fi eliminat din ediția în lucru.`,
                    ` Ofertele și edițiile publicate rămân păstrate.`,
                  ],
                }),
              ],
            }),
            (0, z.jsxs)(Eh, {
              children: [
                (0, z.jsx)(Ah, { children: `Anulează` }),
                (0, z.jsx)(kh, {
                  disabled: n,
                  variant: `destructive`,
                  onClick: () => {
                    !E ||
                      n ||
                      (t((e) => wx(e, E.id)),
                      h((e) => e.filter((e) => e !== E.id)),
                      o === E.id && s(null),
                      l(null));
                  },
                  children: `Șterge utilajul`,
                }),
              ],
            }),
          ],
        }),
      }),
      (0, z.jsx)(Sx, {
        state: e,
        edit: t,
        locked: n,
        open: i,
        onClose: () => a(!1),
      }),
    ],
  });
}
var Dx = {
    salary: `lei / lună`,
    meal: `lei / zi`,
    days: `zile / lună`,
    hours: `ore / zi`,
    electricity: `lei / kWh`,
    bagPriceKg: `lei / kg`,
    bagGrams: `g / sac`,
    trayPrice: `lei / tăviță`,
    trayGrams: `g`,
    stretchPriceKg: `lei / kg`,
    stretchGrams: `g / palet`,
    palletPrice: `lei / palet`,
    palletKg: `kg`,
    packagingTax: `lei / kg`,
    unitsPallet: `buc / palet`,
    truckKm: `lei / km`,
    truckReturn: `×`,
    tirKm: `lei / km`,
    tirCapacityFactor: `×`,
    pallexRate: `lei`,
    fx: `lei / €`,
    vat: `%`,
    scrapPer1000: `buc / 1.000`,
    productionOverhead: `%`,
    indirect: `%`,
    profit: `%`,
    rounding: `zecimale`,
  },
  Ox = [
    {
      id: `staff`,
      label: `Personal`,
      icon: yt,
      hint: `O singură setare pentru salarii și bonuri. Numărul de operatori se stabilește la fiecare utilaj.`,
      items: [
        [`salary`, `Cost lunar / operator`, `lei / lună`],
        [`meal`, `Bon de masă`, `lei / zi`],
        [`days`, `Zile lucrate`, `zile / lună`],
        [`hours`, `Ore lucrate`, `ore / zi`],
      ],
    },
    {
      id: `energy`,
      label: `Energie`,
      icon: xt,
      hint: `Tariful se aplică tuturor utilajelor. Consumul fiecărui utilaj se completează la Utilaje.`,
      items: [[`electricity`, `Energie electrică`, `lei / kWh`]],
    },
    {
      id: `packaging`,
      label: `Ambalaje`,
      icon: Qe,
      hint: `Prețuri comune pentru ambalaje. În Produse bifezi ce se folosește și câte bucăți intră în fiecare ambalaj.`,
      items: [
        [`bagPriceKg`, `Folie pentru sac / husă`, `lei / kg`],
        [`bagGrams`, `Greutate sac / husă`, `g / ambalaj`],
        [`trayPrice`, `Tăviță de carton`, `lei / tăviță`],
        [`trayGrams`, `Greutate tăviță`, `g`],
        [`stretchPriceKg`, `Stretch`, `lei / kg`],
        [`stretchGrams`, `Stretch consumat`, `g / palet`],
        [`palletPrice`, `Palet`, `lei / palet`],
        [`palletKg`, `Greutate palet`, `kg`],
        [`packagingTax`, `Taxă ambalaje folosită în calcul`, `lei / kg`],
        [
          `unitsPallet`,
          `Bucăți / palet, dacă produsul nu are o valoare proprie`,
          `buc`,
        ],
      ],
    },
    {
      id: `freight`,
      label: `Transport`,
      icon: _t,
      hint: `Aceste costuri sunt pentru livrarea produselor către client. Transportul preformelor până la Focșani se completează la furnizori.`,
      items: [
        [`truckKm`, `Camion`, `lei / km`],
        [`truckReturn`, `Drum camion`, `1 = dus; 2 = dus-întors`],
        [`tirKm`, `TIR`, `lei / km`],
        [`tirCapacityFactor`, `Capacitate TIR față de camion`, `multiplicator`],
        [`pallexRate`, `Tarif istoric`, `lei`],
      ],
    },
    {
      id: `general`,
      label: `Curs & costuri generale`,
      icon: ut,
      hint: `Cursul se folosește doar la valorile exprimate în euro. Transportul în lei rămâne în lei.`,
      items: [
        [`fx`, `Curs euro`, `lei / EUR`],
        [`vat`, `TVA`, `%`, !0],
        [
          `scrapPer1000`,
          `Preforme în plus pentru 1.000 produse bune`,
          `30 = consum 1.030 / 1.000`,
        ],
        [`productionOverhead`, `Cheltuieli indirecte de producție`, `%`, !0],
        [`indirect`, `Cheltuieli indirecte generale`, `%`, !0],
        [`profit`, `Profit inclus în baza de calcul`, `%`, !0],
        [`rounding`, `Zecimale pentru prețul fără TVA`, `2–6`],
      ],
    },
  ];
function kx({ state: e, edit: t, locked: n, advanced: r, go: i }) {
  let [a, o] = (0, _.useState)(`staff`),
    [s, c] = (0, _.useState)(`all`),
    l = Ox.find((e) => e.id === a),
    u = r && s !== `all` && [`staff`, `energy`, `packaging`].includes(a),
    d = { ...e.config, ...(u ? e.expenseOverrides?.[s] : {}) };
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsx)(`div`, {
        className: `section-tabs`,
        children: (0, z.jsx)(ax, {
          value: a,
          onValueChange: o,
          children: (0, z.jsx)(sx, {
            children: Ox.map((e) =>
              (0, z.jsxs)(
                cx,
                {
                  value: e.id,
                  children: [(0, z.jsx)(e.icon, { size: 16 }), e.label],
                },
                e.id,
              ),
            ),
          }),
        }),
      }),
      a === `packaging`
        ? (0, z.jsx)(wb, { state: e, edit: t, locked: n, advanced: r, go: i })
        : a === `freight`
          ? (0, z.jsx)(gx, { state: e, edit: t, locked: n })
          : (0, z.jsxs)(`section`, {
              className: `panel expense-panel`,
              "data-expense": a,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `panel-title`,
                  children: [
                    (0, z.jsxs)(`div`, {
                      children: [
                        (0, z.jsx)(`h2`, { children: l.label }),
                        (0, z.jsx)(`p`, {
                          className: `muted`,
                          children: l.hint,
                        }),
                      ],
                    }),
                    [`staff`, `energy`].includes(a) &&
                      (0, z.jsxs)(H, {
                        variant: `outline`,
                        onClick: () => i?.(`machines`),
                        children: [
                          `Vezi utilajele`,
                          (0, z.jsx)(Ee, { size: 16 }),
                        ],
                      }),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  className: `panel-pad`,
                  children: [
                    r &&
                      [`staff`, `energy`, `packaging`].includes(a) &&
                      (0, z.jsxs)(`div`, {
                        className: `scope-picker`,
                        children: [
                          (0, z.jsx)(Q, {
                            label: `Aplicare`,
                            children: (0, z.jsx)(Z, {
                              value: s,
                              onChange: c,
                              options: [
                                {
                                  value: `all`,
                                  label: `Cheltuieli comune · toate secțiile`,
                                },
                                ...Xy,
                              ],
                            }),
                          }),
                          (0, z.jsx)(`p`, {
                            className: `muted`,
                            children: `Valorile proprii secției înlocuiesc doar cheltuielile bifate.`,
                          }),
                        ],
                      }),
                    (0, z.jsx)(`div`, {
                      className: `expense-grid`,
                      children: l.items.map(([r, i, a, o]) => {
                        let c = u && e.expenseOverrides?.[s]?.[r] != null;
                        return (0, z.jsxs)(
                          `div`,
                          {
                            className: `expense-card`,
                            "data-cost": r,
                            children: [
                              (0, z.jsx)(Q, {
                                label: i,
                                hint: r === `scrapPer1000` ? a : void 0,
                                children: (0, z.jsx)($, {
                                  unit: Dx[r],
                                  label: i,
                                  disabled: n || (u && !c),
                                  value: d[r],
                                  percent: o,
                                  onChange: (e) =>
                                    t((t) => {
                                      u
                                        ? ((t.expenseOverrides ??= {}),
                                          (t.expenseOverrides[s] ??= {}),
                                          (t.expenseOverrides[s][r] = e))
                                        : (t.config[r] = e);
                                    }),
                                }),
                              }),
                              u &&
                                (0, z.jsx)($y, {
                                  disabled: n,
                                  checked: !!c,
                                  onChange: (e) =>
                                    t((t) => {
                                      ((t.expenseOverrides ??= {}),
                                        (t.expenseOverrides[s] ??= {}),
                                        e
                                          ? (t.expenseOverrides[s][r] =
                                              t.config[r])
                                          : delete t.expenseOverrides[s][r]);
                                    }),
                                  children: `Valoare proprie acestei secții`,
                                }),
                            ],
                          },
                          r,
                        );
                      }),
                    }),
                    a === `staff` &&
                      (0, z.jsxs)(`div`, {
                        className: `expense-result`,
                        children: [
                          (0, z.jsx)(yt, {}),
                          (0, z.jsxs)(`div`, {
                            children: [
                              (0, z.jsx)(`span`, {
                                children: `Cost calculat pentru un operator`,
                              }),
                              (0, z.jsxs)(`strong`, {
                                children: [
                                  _h(
                                    (d.salary / d.days + d.meal) / d.hours || 0,
                                    2,
                                  ),
                                  ` / oră`,
                                ],
                              }),
                              (0, z.jsx)(`small`, {
                                children: `(cost lunar ÷ zile + bon zilnic) ÷ ore. Suma lunară trebuie să reprezinte costul pe care dorești să îl incluzi pentru firmă.`,
                              }),
                            ],
                          }),
                        ],
                      }),
                    a === `general` &&
                      (0, z.jsxs)(`div`, {
                        className: `subtle-note`,
                        children: [
                          `Adaosurile pentru reprezentant, distribuitor și producători se stabilesc în `,
                          (0, z.jsx)(`button`, {
                            className: `text-link`,
                            onClick: () => i?.(`policies`),
                            children: `Politici comerciale`,
                          }),
                          `.`,
                        ],
                      }),
                    a === `freight` &&
                      (0, z.jsxs)(`details`, {
                        className: `advanced-box`,
                        children: [
                          (0, z.jsx)(`summary`, {
                            children: `Distanțele pe județe`,
                          }),
                          (0, z.jsx)(`div`, {
                            className: `distance-grid`,
                            children: e.counties.map((e) =>
                              (0, z.jsx)(
                                Q,
                                {
                                  label: e.name,
                                  children: (0, z.jsx)($, {
                                    unit: `km`,
                                    disabled: n,
                                    value: e.distance,
                                    onChange: (n) =>
                                      t((t) => {
                                        t.counties.find(
                                          (t) => t.id === e.id,
                                        ).distance = n ?? 0;
                                      }),
                                  }),
                                },
                                e.id,
                              ),
                            ),
                          }),
                        ],
                      }),
                  ],
                }),
              ],
            }),
    ],
  });
}
function Ax({ state: e, edit: t, locked: n, go: r }) {
  let i = e.preforms.filter((t) => py(e, t).selected).length,
    a = e.products.filter(
      (t) =>
        gy(e, t, { county: `vrancea`, segment: `distributor`, delivery: `exw` })
          .ok,
    ).length;
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsxs)(`section`, {
        className: `welcome-panel`,
        children: [
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsx)(`p`, {
                className: `eyebrow`,
                children: `CONFIGURAREA COMPANIEI`,
              }),
              (0, z.jsx)(`h2`, {
                children: `Costurile și politica de vânzare`,
              }),
              (0, z.jsx)(`p`, {
                children: `Începi cu cheltuielile și furnizorii, aloci utilajele, apoi stabilești politica de vânzare.`,
              }),
            ],
          }),
          (0, z.jsxs)(`div`, {
            className: `welcome-counts`,
            children: [
              (0, z.jsxs)(`strong`, {
                children: [
                  e.products.length,
                  (0, z.jsx)(`span`, { children: `variante de produs` }),
                ],
              }),
              (0, z.jsxs)(`strong`, {
                children: [
                  e.preforms.length,
                  (0, z.jsx)(`span`, { children: `preforme distincte` }),
                ],
              }),
              (0, z.jsxs)(`strong`, {
                children: [
                  e.suppliers.length,
                  (0, z.jsx)(`span`, { children: `furnizori` }),
                ],
              }),
            ],
          }),
        ],
      }),
      (0, z.jsx)(`div`, {
        className: `quick-params home-params`,
        children: [
          [`fx`, `Curs euro`],
          [`electricity`, `Energie`],
          [`salary`, `Cost lunar / operator`],
        ].map(([r, i]) =>
          (0, z.jsx)(
            `div`,
            {
              className: `quick-param`,
              children: (0, z.jsx)(Q, {
                label: i,
                children: (0, z.jsx)($, {
                  unit: Dx[r],
                  label: i,
                  disabled: n,
                  value: e.config[r],
                  onChange: (e) =>
                    t((t) => {
                      t.config[r] = e;
                    }),
                }),
              }),
            },
            r,
          ),
        ),
      }),
      (0, z.jsx)(`div`, {
        className: `setup-cards`,
        children: [
          {
            id: `expenses`,
            icon: yt,
            title: `1. Cheltuielile companiei`,
            text: `Salarii, bonuri de masă, curent, ambalaje și transport.`,
            detail: `Le introduci o singură dată.`,
          },
          {
            id: `preforms`,
            icon: Qe,
            title: `2. Preforme și furnizori`,
            text: `Toate gramajele și ofertele, într-un tabel comparativ.`,
            detail: `${i} din ${e.preforms.length} preforme cu un cost complet.`,
          },
          {
            id: `machines`,
            icon: Be,
            title: `3. Utilaje și productivitate`,
            text: `Consumul, operatorii și capacitatea fiecărui utilaj.`,
            detail: `${e.machines?.length || 0} utilaje / grupe configurabile.`,
          },
          {
            id: `costs`,
            icon: ut,
            title: `4. Produsele și ambalarea`,
            text: `Alegi preforma, utilajul și bifezi ambalajele folosite.`,
            detail: `${a} din ${e.products.length} variante cu un calcul complet.`,
          },
          {
            id: `policies`,
            icon: pt,
            title: `5. Politica comercială`,
            text: `Adaosuri pe categorie de client, județ și produs.`,
            detail: `Toate excepțiile comerciale sunt aici.`,
          },
          {
            id: `versions`,
            icon: Ne,
            title: `6. Prețurile pentru echipă`,
            text: `Păstrezi o versiune și o activezi pentru ofertare.`,
            detail: `Ofertele emise își păstrează prețurile.`,
          },
        ].map((e) =>
          (0, z.jsxs)(
            `button`,
            {
              className: `setup-card`,
              "data-area": e.id,
              onClick: () => r?.(e.id),
              children: [
                (0, z.jsx)(e.icon, {}),
                (0, z.jsx)(`h3`, { children: e.title }),
                (0, z.jsx)(`p`, { children: e.text }),
                (0, z.jsx)(`small`, { children: e.detail }),
                (0, z.jsx)(Ee, { className: `card-arrow`, size: 17 }),
              ],
            },
            e.id,
          ),
        ),
      }),
      (0, z.jsx)(`p`, {
        className: `subtle-note`,
        children: `Catalogul include specificațiile și furnizorii asociați. Completezi sau actualizezi tarifele și baxarea fiecărui furnizor. Cheltuielile și productivitățile din modelul inițial rămân editabile.`,
      }),
    ],
  });
}
var jx = {
  host: ``,
  port: 587,
  security: `starttls`,
  username: ``,
  password: ``,
  name: `ELECTRIC SRL`,
  from: ``,
  replyTo: ``,
  configured: !1,
  passwordConfigured: !1,
};
function Mx() {
  let [e, t] = (0, _.useState)(jx),
    [n, r] = (0, _.useState)(!1),
    [i, a] = (0, _.useState)(!1),
    [o, s] = (0, _.useState)(!0),
    [c, l] = (0, _.useState)(!1),
    [u, d] = (0, _.useState)(``),
    [f, p] = (0, _.useState)({ host: ``, username: `` });
  function m(e) {
    (t({ ...jx, ...e, password: `` }),
      p({ host: e.host, username: e.username }),
      l(!1));
  }
  (0, _.useEffect)(() => {
    bh(`email/settings`)
      .then(m)
      .catch((e) => F.error(e.message))
      .finally(() => s(!1));
  }, []);
  let h = (e, n) => {
      (t((t) => ({ ...t, [e]: n })), l(!0), d(``));
    },
    g =
      e.host.trim().toLowerCase() !== f.host ||
      e.username.trim() !== f.username;
  return (0, z.jsxs)(`section`, {
    className: `panel`,
    style: { maxWidth: 900 },
    children: [
      (0, z.jsxs)(`div`, {
        className: `panel-title`,
        children: [
          (0, z.jsxs)(`div`, {
            children: [
              (0, z.jsx)(`h2`, { children: `E-mail · SMTP` }),
              (0, z.jsx)(`p`, {
                className: `muted`,
                children: `Ofertele pleacă din contul firmei, cu PDF-ul atașat.`,
              }),
            ],
          }),
          (0, z.jsx)(`span`, {
            className: `chip ` + (e.configured ? `green` : `amber`),
            children: e.configured ? `Configurat` : `De conectat`,
          }),
        ],
      }),
      (0, z.jsxs)(`div`, {
        className: `panel-pad`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `info-note`,
            style: {
              display: `flex`,
              alignItems: `center`,
              gap: 8,
              marginTop: 0,
            },
            children: [
              (0, z.jsx)(dt, { size: 18 }),
              (0, z.jsxs)(`span`, {
                children: [
                  (0, z.jsx)(`b`, { children: `Port 587 · STARTTLS` }),
                  ` · Conexiune criptată, cu verificarea certificatului.`,
                ],
              }),
            ],
          }),
          (0, z.jsx)(`form`, {
            onSubmit: async (t) => {
              (t.preventDefault(), r(!0), d(``));
              try {
                (await bh(`email/settings`, e),
                  m(await bh(`email/settings`)),
                  F.success(`Setările SMTP au fost salvate.`));
              } catch (e) {
                F.error(e.message);
              } finally {
                r(!1);
              }
            },
            children: (0, z.jsxs)(`fieldset`, {
              disabled: n || i || o,
              style: { border: 0, padding: 0, margin: 0 },
              children: [
                (0, z.jsxs)(`div`, {
                  className: `form-grid`,
                  children: [
                    (0, z.jsx)(Q, {
                      label: `Server SMTP`,
                      hint: `Numele serverului primit de la IT, fără port sau https://.`,
                      children: (0, z.jsx)(Hy, {
                        required: !0,
                        autoComplete: `off`,
                        placeholder: `smtp.exemplu.ro`,
                        value: e.host,
                        onChange: (e) => h(`host`, e.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Utilizator SMTP`,
                      children: (0, z.jsx)(Hy, {
                        required: !0,
                        autoComplete: `off`,
                        placeholder: `oferte@electricsrl.ro`,
                        value: e.username,
                        onChange: (e) => h(`username`, e.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Parolă SMTP`,
                      hint: g
                        ? `Serverul sau utilizatorul s-a schimbat. Introdu parola acestui cont.`
                        : e.passwordConfigured
                          ? `Lasă gol pentru a păstra parola salvată.`
                          : `Parola contului sau parola de aplicație furnizată de IT.`,
                      children: (0, z.jsx)(Hy, {
                        type: `password`,
                        required: !e.passwordConfigured || g,
                        autoComplete: `new-password`,
                        value: e.password,
                        placeholder: e.passwordConfigured
                          ? `Parolă salvată`
                          : ``,
                        onChange: (e) => h(`password`, e.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Numele expeditorului`,
                      children: (0, z.jsx)(Hy, {
                        required: !0,
                        maxLength: 100,
                        value: e.name,
                        onChange: (e) => h(`name`, e.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Adresa expeditorului`,
                      children: (0, z.jsx)(Hy, {
                        type: `email`,
                        required: !0,
                        placeholder: `oferte@electricsrl.ro`,
                        value: e.from,
                        onChange: (e) => h(`from`, e.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Adresa pentru răspunsuri`,
                      children: (0, z.jsx)(Hy, {
                        type: `email`,
                        required: !0,
                        placeholder: `oferte@electricsrl.ro`,
                        value: e.replyTo,
                        onChange: (e) => h(`replyTo`, e.target.value),
                      }),
                    }),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  style: {
                    display: `flex`,
                    flexWrap: `wrap`,
                    gap: 8,
                    marginTop: 12,
                  },
                  children: [
                    (0, z.jsxs)(H, {
                      type: `submit`,
                      children: [
                        n
                          ? (0, z.jsx)(Ke, { className: `spin` })
                          : (0, z.jsx)(Ye, {}),
                        `Salvează setările`,
                      ],
                    }),
                    (0, z.jsxs)(H, {
                      type: `button`,
                      variant: `outline`,
                      disabled: !e.configured || c,
                      onClick: async () => {
                        (a(!0), d(``));
                        try {
                          (d((await bh(`email/check`, {})).message),
                            F.success(`Conexiunea SMTP funcționează.`));
                        } catch (e) {
                          F.error(e.message);
                        } finally {
                          a(!1);
                        }
                      },
                      children: [
                        i
                          ? (0, z.jsx)(Ke, { className: `spin` })
                          : (0, z.jsx)(nt, {}),
                        `Verifică conexiunea`,
                      ],
                    }),
                  ],
                }),
              ],
            }),
          }),
          (0, z.jsxs)(`p`, {
            className: `help-text`,
            children: [
              c ? `Salvează modificările înainte de verificare. ` : ``,
              `Verificarea testează conexiunea și autentificarea, fără să trimită e-mailuri. Parola nu apare în exportul datelor comerciale.`,
            ],
          }),
          u &&
            (0, z.jsx)(`p`, {
              role: `status`,
              className: `info-note`,
              children: u,
            }),
        ],
      }),
    ],
  });
}
var Nx = Mx;
function Px({ offer: e, onClose: t, onRevise: n }) {
  let [r, i] = (0, _.useState)(``),
    [a, o] = (0, _.useState)(!1),
    [s, c] = (0, _.useState)(!1),
    [l, u] = (0, _.useState)(!1),
    [d, f] = (0, _.useState)(!1),
    [p, m] = (0, _.useState)(!1),
    [h, g] = (0, _.useState)({ to: ``, subject: ``, message: `` }),
    v = (0, _.useRef)(``);
  (0, _.useEffect)(() => {
    if (e) {
      if (
        (f(!1),
        m(!1),
        (v.current = ``),
        g({
          to: ``,
          subject: `ELECTRIC SRL · ${e.title} · ${e.number}`,
          message: `Bună ziua,\n\nVă transmitem atașat ${e.documentVersion >= 5 ? `lista de prețuri` : `oferta solicitată`}${e.customer ? ` pentru ` + e.customer : ``}.\n\n${
            e.documentVersion >= 3
              ? (e.delivery === `exw`
                  ? `Ridicare de la fabrica ELECTRIC SRL din Focșani. Transportul nu este inclus.`
                  : `Transportul este inclus până la ` + Eb(e) + `.`) +
                `

`
              : ``
          }Oferta este valabilă până la ${new Date(e.validUntil).toLocaleDateString(`ro-RO`)}. Pentru detalii sau ajustarea selecției de produse, ne puteți răspunde la acest mesaj.\n\nCu stimă,\nEchipa ELECTRIC SRL`,
        }),
        e.pdfBase64)
      ) {
        let t = Uint8Array.from(atob(e.pdfBase64), (e) => e.charCodeAt(0)),
          n = URL.createObjectURL(new Blob([t], { type: `application/pdf` }));
        return (i(n), () => URL.revokeObjectURL(n));
      }
      i(``);
    }
  }, [e]);
  let y = e?.preview ? r : e ? `/api/quote/${e.id}/pdf` : ``;
  async function b(t) {
    u(!0);
    try {
      v.current ||= gb();
      let n = { ...h, requestKey: v.current, confirm: p };
      if (t)
        (await bh(`quote/${e.id}/email`, n),
          f(!0),
          F.success(`E-mailul a fost acceptat de serviciul de trimitere.`));
      else {
        let t = await fetch(`/api/quote/${e.id}/eml`, {
          method: `POST`,
          headers: { "Content-Type": `application/json` },
          body: JSON.stringify(n),
        });
        if (!t.ok) {
          let e = await t.json();
          throw Error(e.error);
        }
        let r = URL.createObjectURL(await t.blob()),
          i = document.createElement(`a`);
        ((i.href = r),
          (i.download = e.number + `.eml`),
          i.click(),
          setTimeout(() => URL.revokeObjectURL(r), 1e3),
          F.success(`E-mailul cu PDF atașat a fost descărcat.`));
      }
    } catch (e) {
      F.error(e.message);
    } finally {
      u(!1);
    }
  }
  let x = (e, t) => {
    (g((n) => ({ ...n, [e]: t })), (v.current = ``), f(!1), m(!1));
  };
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsx)(bm, {
        open: !!e,
        onOpenChange: (e) => !e && t(),
        children: (0, z.jsxs)(Cm, {
          className: `offer-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, {
                  children: e?.preview
                    ? e.documentVersion >= 5
                      ? `Previzualizare listă de prețuri`
                      : `Previzualizare ofertă`
                    : e?.title,
                }),
                (0, z.jsxs)(Dm, {
                  children: [
                    e?.number,
                    ` · `,
                    e?.customer || `Listă de prețuri`,
                    ` · `,
                    e?.editionName,
                  ],
                }),
              ],
            }),
            e &&
              (0, z.jsxs)(z.Fragment, {
                children: [
                  (0, z.jsxs)(`div`, {
                    className: `offer-meta`,
                    children: [
                      (0, z.jsx)(`span`, { children: e.countyName }),
                      (0, z.jsx)(`span`, { children: e.segmentName }),
                      (0, z.jsx)(`span`, { children: e.deliveryName }),
                      e.documentVersion >= 3 &&
                        (0, z.jsx)(`span`, { children: Eb(e) }),
                      (0, z.jsx)(`span`, {
                        children:
                          e.documentVersion >= 5
                            ? `${e.lines.length} poziții · prețuri unitare`
                            : _h(e.totalGross, 2) + ` cu TVA`,
                      }),
                    ],
                  }),
                  e.historicalEdition &&
                    (0, z.jsx)(`p`, {
                      className: `info-note`,
                      children: `Ofertă emisă conform unei ediții istorice selectate explicit.`,
                    }),
                  e.lines?.some((e) => e.comparison) &&
                    (0, z.jsxs)(`details`, {
                      className: `saved-comparison`,
                      open: !!e.previousOfferNumber,
                      children: [
                        (0, z.jsx)(`summary`, {
                          children: e.previousOfferNumber
                            ? `Evoluția prețurilor față de lista anterioară`
                            : `Comparația cu oferta sursă · uz intern`,
                        }),
                        (0, z.jsxs)(Mh, {
                          children: [
                            (0, z.jsx)(Nh, {
                              children: (0, z.jsxs)(W, {
                                children: [
                                  (0, z.jsx)(G, { children: `Produs` }),
                                  (0, z.jsx)(G, { children: `Preț vechi net` }),
                                  (0, z.jsx)(G, {
                                    children: `Preț ELECTRIC net`,
                                  }),
                                  (0, z.jsx)(G, { children: `Diferență` }),
                                ],
                              }),
                            }),
                            (0, z.jsx)(Ph, {
                              children: e.lines
                                .filter((e) => e.comparison)
                                .map((e) =>
                                  (0, z.jsxs)(
                                    W,
                                    {
                                      children: [
                                        (0, z.jsxs)(K, {
                                          children: [
                                            e.name,
                                            (0, z.jsxs)(`small`, {
                                              className: `cell-small`,
                                              children: [
                                                `Sursă: `,
                                                e.comparison.source.name,
                                                ` · / `,
                                                e.unit,
                                              ],
                                            }),
                                          ],
                                        }),
                                        (0, z.jsx)(K, {
                                          children:
                                            e.comparison.oldNet == null
                                              ? `Necomparabil`
                                              : _h(e.comparison.oldNet),
                                        }),
                                        (0, z.jsx)(K, {
                                          children: _h(e.comparison.newNet),
                                        }),
                                        (0, z.jsx)(K, {
                                          children:
                                            e.comparison.difference == null
                                              ? e.comparison.issue
                                              : _h(e.comparison.difference),
                                        }),
                                      ],
                                    },
                                    e.id,
                                  ),
                                ),
                            }),
                          ],
                        }),
                        (0, z.jsx)(`p`, {
                          className: `help-text`,
                          children: e.previousOfferNumber
                            ? `Documentul prezintă prețurile anterioare ELECTRIC alături de cele actualizate.`
                            : `Prețurile altor furnizori rămân în istoricul intern; documentul clientului conține prețurile ELECTRIC.`,
                        }),
                      ],
                    }),
                  e.preview &&
                    (0, z.jsx)(`p`, {
                      className: `preview-note`,
                      children: `Documentul intră în istoric după salvare.`,
                    }),
                  y
                    ? (0, z.jsx)(`iframe`, {
                        title: `Previzualizare PDF ofertă`,
                        className: `pdf-preview`,
                        src: y + `#toolbar=0&navpanes=0`,
                      })
                    : (0, z.jsxs)(`div`, {
                        className: `loading-state`,
                        children: [
                          (0, z.jsx)(Ke, { className: `spin` }),
                          `Se pregătește documentul…`,
                        ],
                      }),
                  (0, z.jsx)(`p`, {
                    className: `help-text`,
                    children: `Dacă previzualizarea nu apare pe dispozitivul tău, deschide sau descarcă PDF-ul.`,
                  }),
                  (0, z.jsxs)(Tm, {
                    children: [
                      !e.preview &&
                        (0, z.jsxs)(H, {
                          variant: `outline`,
                          onClick: () => n(e),
                          children: [
                            (0, z.jsx)(Ie, {}),
                            `Reofertează cu ediția activă`,
                          ],
                        }),
                      (0, z.jsx)(H, {
                        variant: `outline`,
                        asChild: !0,
                        children: (0, z.jsx)(`a`, {
                          href: y,
                          target: `_blank`,
                          rel: `noreferrer`,
                          children: `Deschide PDF`,
                        }),
                      }),
                      (0, z.jsx)(H, {
                        variant: `outline`,
                        asChild: !0,
                        children: (0, z.jsxs)(`a`, {
                          href: e.preview
                            ? y
                            : `/api/quote/${e.id}/pdf?download=1`,
                          download: e.number + `.pdf`,
                          children: [(0, z.jsx)(Re, {}), `Descarcă PDF`],
                        }),
                      }),
                      !e.preview &&
                        (0, z.jsxs)(H, {
                          onClick: async () => {
                            try {
                              (c((await bh(`email/settings`)).configured),
                                o(!0));
                            } catch (e) {
                              F.error(e.message);
                            }
                          },
                          children: [(0, z.jsx)(Ye, {}), `Trimite prin e-mail`],
                        }),
                    ],
                  }),
                  e.deliveries?.length > 0 &&
                    (0, z.jsxs)(`p`, {
                      className: `help-text`,
                      children: [
                        `Ultima încercare: `,
                        e.deliveries[0].recipient,
                        ` · `,
                        e.deliveries[0].status === `accepted`
                          ? `acceptată de serviciul de e-mail`
                          : e.deliveries[0].status === `failed`
                            ? `respinsă`
                            : e.deliveries[0].status === `uncertain`
                              ? `neconfirmată · administratorul trebuie să verifice jurnalul SMTP`
                              : `în așteptarea confirmării`,
                      ],
                    }),
                ],
              }),
          ],
        }),
      }),
      (0, z.jsx)(bm, {
        open: a,
        onOpenChange: o,
        children: (0, z.jsxs)(Cm, {
          className: `offer-dialog`,
          children: [
            (0, z.jsxs)(wm, {
              children: [
                (0, z.jsx)(Em, { children: `Trimite oferta prin e-mail` }),
                (0, z.jsx)(Dm, {
                  children: `Verifică destinatarul, mesajul și PDF-ul înainte de trimitere.`,
                }),
              ],
            }),
            (0, z.jsxs)(`div`, {
              className: `email-compose`,
              children: [
                (0, z.jsxs)(`div`, {
                  children: [
                    (0, z.jsx)(Q, {
                      label: `Către`,
                      children: (0, z.jsx)(Hy, {
                        type: `email`,
                        placeholder: `client@firma.ro`,
                        value: h.to,
                        onChange: (e) => x(`to`, e.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Subiect`,
                      children: (0, z.jsx)(Hy, {
                        value: h.subject,
                        onChange: (e) => x(`subject`, e.target.value),
                      }),
                    }),
                    (0, z.jsx)(Q, {
                      label: `Mesaj`,
                      children: (0, z.jsx)(nb, {
                        rows: 10,
                        value: h.message,
                        onChange: (e) => x(`message`, e.target.value),
                      }),
                    }),
                    (0, z.jsxs)(`label`, {
                      className: `check-label`,
                      children: [
                        (0, z.jsx)(jh, {
                          checked: p,
                          onCheckedChange: (e) => m(e === !0),
                        }),
                        `Am verificat destinatarul și oferta atașată.`,
                      ],
                    }),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  children: [
                    (0, z.jsxs)(`div`, {
                      className: `email-body-preview`,
                      children: [
                        (0, z.jsx)(`b`, { children: h.subject }),
                        (0, z.jsx)(`br`, {}),
                        (0, z.jsx)(`br`, {}),
                        h.message,
                        (0, z.jsxs)(`div`, {
                          className: `attachment-chip`,
                          children: [
                            (0, z.jsx)(et, { size: 16 }),
                            e?.number,
                            `.pdf`,
                          ],
                        }),
                      ],
                    }),
                    !s &&
                      (0, z.jsx)(`div`, {
                        className: `info-note`,
                        children: `Trimiterea directă necesită configurarea expeditorului în „E-mail & documente”. Poți descărca acum mesajul cu PDF atașat și îl poți deschide într-o aplicație de e-mail compatibilă.`,
                      }),
                    d &&
                      (0, z.jsxs)(`div`, {
                        className: `landed-price`,
                        children: [
                          (0, z.jsx)(Ne, {}),
                          (0, z.jsxs)(`p`, {
                            children: [
                              `Mesaj acceptat pentru trimitere către `,
                              h.to,
                              `. Acceptarea nu confirmă livrarea în inbox.`,
                            ],
                          }),
                        ],
                      }),
                  ],
                }),
              ],
            }),
            (0, z.jsxs)(Tm, {
              children: [
                (0, z.jsxs)(H, {
                  variant: `outline`,
                  disabled: l || !h.to || !h.subject,
                  onClick: () => b(!1),
                  children: [(0, z.jsx)(Re, {}), `Descarcă e-mail (.eml)`],
                }),
                (0, z.jsxs)(H, {
                  disabled: !s || l || !p || !h.to || d,
                  onClick: () => b(!0),
                  children: [
                    l
                      ? (0, z.jsx)(Ke, { className: `spin` })
                      : (0, z.jsx)(lt, {}),
                    `Trimite oferta`,
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
    ],
  });
}
var Fx = [
  `#d8312d`,
  `#d87e31`,
  `#cca647`,
  `#657dc2`,
  `#8e6cba`,
  `#439ab0`,
  `#4c927e`,
  `#b5758e`,
  `#8c8f55`,
  `#545d70`,
  `#786352`,
  `#a6535a`,
  `#377797`,
  `#777f9d`,
  `#a3a5ad`,
];
function Ix({
  state: e,
  edit: t,
  locked: n,
  context: r,
  setContext: i,
  onOffer: a,
  onFormula: o,
}) {
  let [s, c] = (0, _.useState)(`pet`),
    [l, u] = (0, _.useState)(``),
    [d, f] = (0, _.useState)(``),
    [p, m] = (0, _.useState)(``),
    [h, g] = (0, _.useState)(null),
    [v, y] = (0, _.useState)(
      `Care costuri au ponderea cea mai mare și ce merită verificat?`,
    ),
    [b, x] = (0, _.useState)(null),
    [S, C] = (0, _.useState)(!1),
    [w, T] = (0, _.useState)(``),
    E = e.products.filter(
      (e) =>
        e.active &&
        e.family === s &&
        e.name.toLowerCase().includes(d.toLowerCase()),
    ),
    D = E.find((e) => e.id === l) || E[0],
    O = D ? gy(e, D, r) : null,
    ee = e.localities?.find(
      (e) => e.id === r.locality && e.countyId === r.county,
    ),
    te = e.counties.find((e) => e.id === r.county),
    k = Object.entries(O?.breakdown || {}).filter(
      ([, e]) => Math.abs(e) > 1e-12,
    ),
    A = O?.net || 0,
    j = JSON.stringify([D?.id, r, e]),
    M = (0, _.useRef)(j);
  ((M.current = j),
    (0, _.useEffect)(() => {
      (x(null), T(``));
    }, [j]));
  let N = k.some(([e, t]) => t < -1e-6 && e !== `Rotunjire`),
    P = k.reduce((e, [, t]) => e + Math.max(0, t), 0);
  async function ne() {
    if (!D) return;
    (C(!0), T(``));
    let t = j;
    try {
      let n = await bh(`ai/analyze`, {
        state: e,
        family: s,
        productId: D.id,
        context: r,
        question: v,
      });
      M.current === t && x(n);
    } catch (e) {
      M.current === t && T(e.message);
    } finally {
      C(!1);
    }
  }
  function re() {
    if (!p.trim() || h == null) return;
    if (
      e.localities?.find(
        (e) =>
          e.countyId === r.county &&
          e.name.toLocaleLowerCase(`ro`) === p.trim().toLocaleLowerCase(`ro`),
      )
    ) {
      F.error(
        `Localitatea există deja. Modifică distanța din lista de mai jos.`,
      );
      return;
    }
    let n = gb();
    (t((e) => {
      ((e.localities ??= []),
        e.localities.push({
          id: n,
          countyId: r.county,
          name: p.trim(),
          distance: h,
        }));
    }),
      i({ ...r, locality: n }),
      m(``),
      g(null));
  }
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsxs)(`section`, {
        className: `panel panel-pad analysis-filters`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `form-grid`,
            children: [
              (0, z.jsx)(Q, {
                label: `Familie`,
                children: (0, z.jsx)(Z, {
                  label: `Familie analizată`,
                  value: s,
                  onChange: (e) => {
                    (c(e), f(``), u(``));
                  },
                  options: Object.entries(gh).map(([e, t]) => ({
                    value: e,
                    label: t,
                  })),
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Caută produs`,
                children: (0, z.jsx)(Hy, {
                  placeholder: `Denumire / volum`,
                  value: d,
                  onChange: (e) => f(e.target.value),
                }),
              }),
              (0, z.jsx)(`div`, {
                className: `span-2`,
                children: (0, z.jsx)(Q, {
                  label: `Produs`,
                  children: (0, z.jsx)(Z, {
                    label: `Produs analizat`,
                    value: D?.id || `none`,
                    onChange: u,
                    options: E.length
                      ? E.map((e) => ({ value: e.id, label: Py(e) }))
                      : [{ value: `none`, label: `Niciun produs în selecție` }],
                  }),
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Cantitate analizată`,
                children: (0, z.jsx)($, {
                  unit: D?.unit || `UM`,
                  label: `Cantitate analizată`,
                  value: r.quantity ?? 1e3,
                  onChange: (e) => i({ ...r, quantity: e ?? 1e3 }),
                }),
              }),
              D &&
                Xv(e, D) &&
                (0, z.jsx)(Q, {
                  label: `Ambalare`,
                  children: (0, z.jsx)(Z, {
                    label: `Ambalare analizată`,
                    value: r.packaging ?? Zv(D),
                    onChange: (e) => i({ ...r, packaging: e }),
                    options: qv,
                  }),
                }),
              (0, z.jsx)(Q, {
                label: `Tipul clientului`,
                children: (0, z.jsx)(Z, {
                  label: `Client analizat`,
                  value: r.segment,
                  onChange: (e) => i({ ...r, segment: e }),
                  options: Object.entries(hh).map(([e, t]) => ({
                    value: e,
                    label: t,
                  })),
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Județ`,
                children: (0, z.jsx)(Z, {
                  label: `Județ analizat`,
                  value: r.county,
                  onChange: (e) => i({ ...r, county: e, locality: `` }),
                  options: e.counties.map((e) => ({
                    value: e.id,
                    label: e.name,
                  })),
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Localitate`,
                children: (0, z.jsx)(Z, {
                  label: `Localitate analizată`,
                  value: r.locality || `county`,
                  onChange: (e) =>
                    i({ ...r, locality: e === `county` ? `` : e }),
                  options: [
                    {
                      value: `county`,
                      label: `Distanța de referință a județului`,
                    },
                    ...(e.localities || [])
                      .filter((e) => e.countyId === r.county)
                      .map((e) => ({ value: e.id, label: e.name })),
                  ],
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Varianta de preț`,
                children: (0, z.jsx)(Z, {
                  label: `Livrare analizată`,
                  value: r.delivery,
                  onChange: (e) => i({ ...r, delivery: e }),
                  options: [
                    { value: `truck`, label: `Camion · transport inclus` },
                    { value: `tir`, label: `TIR · transport inclus` },
                    { value: `exw`, label: `Ridicare din fabrică` },
                    { value: `pallex`, label: `Pallex · transport inclus` },
                  ],
                }),
              }),
            ],
          }),
          (0, z.jsxs)(`p`, {
            className: `subtle-note`,
            children: [
              (0, z.jsx)(Xe, { size: 13 }),
              ee?.name || te?.name,
              ` · `,
              U(ee?.distance ?? te?.distance ?? 0, 0),
              ` km de la Focșani. `,
              !ee &&
                `Selectează sau adaugă localitatea pentru o distanță proprie.`,
            ],
          }),
        ],
      }),
      (0, z.jsxs)(`details`, {
        className: `panel locality-manager`,
        children: [
          (0, z.jsxs)(`summary`, {
            children: [
              (0, z.jsx)(Xe, { size: 16 }),
              `Localități și distanțe de livrare`,
            ],
          }),
          (0, z.jsxs)(`div`, {
            className: `panel-pad`,
            children: [
              (0, z.jsx)(`p`, {
                className: `help-text`,
                children: `Distanța este pe un sens, de la Focșani. Tarifele/km și factorul de retur rămân cele din Cheltuieli. Localitățile preiau politica comercială a județului și se păstrează în fiecare ediție.`,
              }),
              (0, z.jsxs)(`div`, {
                className: `locality-add`,
                children: [
                  (0, z.jsx)(Q, {
                    label: `Localitate nouă · ` + te?.name,
                    children: (0, z.jsx)(Hy, {
                      disabled: n,
                      maxLength: 250,
                      value: p,
                      onChange: (e) => m(e.target.value),
                    }),
                  }),
                  (0, z.jsx)(Q, {
                    label: `Distanță`,
                    children: (0, z.jsx)($, {
                      unit: `km`,
                      disabled: n,
                      value: h,
                      onChange: g,
                    }),
                  }),
                  (0, z.jsxs)(H, {
                    disabled: n || !p.trim() || h == null || h > 1e4,
                    onClick: re,
                    children: [(0, z.jsx)(rt, {}), `Adaugă localitatea`],
                  }),
                ],
              }),
              (e.localities || [])
                .filter((e) => e.countyId === r.county)
                .map((e) =>
                  (0, z.jsxs)(
                    `div`,
                    {
                      className: `locality-row`,
                      children: [
                        (0, z.jsx)(`b`, { children: e.name }),
                        (0, z.jsx)($, {
                          unit: `km`,
                          label: `Distanța până la ` + e.name,
                          disabled: n,
                          value: e.distance,
                          onChange: (n) => {
                            n != null &&
                              n <= 1e4 &&
                              t((t) => {
                                t.localities.find(
                                  (t) => t.id === e.id,
                                ).distance = n;
                              });
                          },
                        }),
                        (0, z.jsx)(H, {
                          variant: `ghost`,
                          size: `icon`,
                          disabled: n,
                          "aria-label": `Șterge localitatea ` + e.name,
                          onClick: () => {
                            (t((t) => {
                              t.localities = t.localities?.filter(
                                (t) => t.id !== e.id,
                              );
                            }),
                              r.locality === e.id && i({ ...r, locality: `` }));
                          },
                          children: (0, z.jsx)(ht, { size: 15 }),
                        }),
                      ],
                    },
                    e.id,
                  ),
                ),
            ],
          }),
        ],
      }),
      D &&
        (0, z.jsxs)(z.Fragment, {
          children: [
            O?.production &&
              (0, z.jsxs)(`div`, {
                className: `production-selected`,
                children: [
                  (0, z.jsx)(`b`, { children: O.production.machineName }),
                  ` · `,
                  O.production.ruleName,
                  ` · `,
                  U(r.quantity ?? 1e3, 0),
                  ` `,
                  D.unit,
                  ` · `,
                  O.production.hourlyOutput == null
                    ? `productivitate necompletată`
                    : U(O.production.hourlyOutput) + ` ` + D.unit + `/oră`,
                ],
              }),
            (0, z.jsxs)(`div`, {
              className: `delivery-price-cards`,
              children: [
                [`truck`, `tir`].map((t) => {
                  let n = gy(e, D, { ...r, delivery: t });
                  return (0, z.jsxs)(
                    `button`,
                    {
                      className:
                        `delivery-price-card ` +
                        (r.delivery === t ? `active` : ``),
                      onClick: () => i({ ...r, delivery: t }),
                      children: [
                        (0, z.jsxs)(`span`, {
                          children: [
                            (0, z.jsx)(_t, { size: 18 }),
                            t === `truck` ? `Preț la camion` : `Preț la TIR`,
                          ],
                        }),
                        (0, z.jsx)(`strong`, {
                          children: n.ok
                            ? _h(
                                n.display,
                                r.segment === `retail` ? 2 : e.config.rounding,
                              )
                            : `De completat`,
                        }),
                        (0, z.jsxs)(`small`, {
                          children: [
                            r.segment === `retail` ? `cu` : `fără`,
                            ` TVA / `,
                            D.unit,
                            ` · transport inclus`,
                          ],
                        }),
                      ],
                    },
                    t,
                  );
                }),
                (0, z.jsxs)(`div`, {
                  className: `delivery-price-card`,
                  children: [
                    (0, z.jsx)(`span`, { children: `Cost de bază` }),
                    (0, z.jsx)(`strong`, {
                      children: O?.ok ? _h(O.base) : `De completat`,
                    }),
                    (0, z.jsx)(`small`, {
                      children: `înainte de adaosul comercial și livrare`,
                    }),
                  ],
                }),
              ],
            }),
            O?.ok
              ? (0, z.jsxs)(`div`, {
                  className: `cost-analysis-grid`,
                  children: [
                    (0, z.jsxs)(`section`, {
                      className: `panel panel-pad`,
                      children: [
                        (0, z.jsxs)(`div`, {
                          className: `panel-title`,
                          children: [
                            (0, z.jsxs)(`div`, {
                              children: [
                                (0, z.jsx)(`h2`, {
                                  children: `Din ce se formează prețul?`,
                                }),
                                (0, z.jsxs)(`p`, {
                                  className: `help-text`,
                                  children: [Py(D), ` · `, hh[r.segment]],
                                }),
                              ],
                            }),
                            (0, z.jsxs)(`strong`, {
                              children: [_h(A), ` / `, D.unit],
                            }),
                          ],
                        }),
                        (0, z.jsxs)(`p`, {
                          className: `help-text`,
                          children: [
                            `Pondere în prețul fără TVA. TVA (`,
                            U(e.config.vat * 100, 0),
                            `%) este separat: `,
                            _h(O.net * e.config.vat),
                            ` / `,
                            D.unit,
                            `, înainte de rotunjirea documentului.`,
                          ],
                        }),
                        !N &&
                          P > 0 &&
                          (0, z.jsx)(`div`, {
                            className: `cost-share-bar`,
                            "aria-label": `Ponderea componentelor în preț`,
                            children: k.map(
                              ([e, t], n) =>
                                t > 0 &&
                                (0, z.jsx)(
                                  `div`,
                                  {
                                    style: {
                                      width: (t / P) * 100 + `%`,
                                      background: Fx[n % Fx.length],
                                    },
                                    title: `${e}: ${_h(t)} · ${U((t / A) * 100, 2)}%`,
                                  },
                                  e,
                                ),
                            ),
                          }),
                        N &&
                          (0, z.jsx)(`p`, {
                            className: `info-note`,
                            children: `Formula include scăderi. Tabelul păstrează contribuțiile cu semnul lor.`,
                          }),
                        O.breakdownNote &&
                          (0, z.jsx)(`p`, {
                            className: `info-note`,
                            children: O.breakdownNote,
                          }),
                        (0, z.jsxs)(Mh, {
                          children: [
                            (0, z.jsx)(Nh, {
                              children: (0, z.jsxs)(W, {
                                children: [
                                  (0, z.jsx)(G, { children: `Componentă` }),
                                  (0, z.jsxs)(G, {
                                    className: `num`,
                                    children: [`Lei / `, D.unit],
                                  }),
                                  (0, z.jsx)(G, {
                                    className: `num`,
                                    children: `Pondere`,
                                  }),
                                ],
                              }),
                            }),
                            (0, z.jsxs)(Ph, {
                              children: [
                                k.map(([e, t], n) =>
                                  (0, z.jsxs)(
                                    W,
                                    {
                                      children: [
                                        (0, z.jsxs)(K, {
                                          children: [
                                            (0, z.jsx)(`span`, {
                                              className: `cost-dot`,
                                              style: {
                                                background: Fx[n % Fx.length],
                                              },
                                            }),
                                            e,
                                          ],
                                        }),
                                        (0, z.jsx)(K, {
                                          className: `num`,
                                          children: U(t, 6),
                                        }),
                                        (0, z.jsx)(K, {
                                          className: `num`,
                                          children: A
                                            ? U((t / A) * 100, 2) + `%`
                                            : `—`,
                                        }),
                                      ],
                                    },
                                    e,
                                  ),
                                ),
                                (0, z.jsxs)(W, {
                                  className: `analysis-total`,
                                  children: [
                                    (0, z.jsx)(K, {
                                      children: `Total fără TVA`,
                                    }),
                                    (0, z.jsx)(K, {
                                      className: `num`,
                                      children: U(A, 6),
                                    }),
                                    (0, z.jsx)(K, {
                                      className: `num`,
                                      children: A ? `100,00%` : `—`,
                                    }),
                                  ],
                                }),
                              ],
                            }),
                          ],
                        }),
                        (0, z.jsx)(`p`, {
                          className: `help-text`,
                          children: `Indirectele generale sunt calculate înaintea profitului din formulă. Adaosul comercial urmează politica aleasă. Aceste adaosuri nu reprezintă profitul net contabil.`,
                        }),
                        (0, z.jsxs)(`div`, {
                          className: `row-actions`,
                          children: [
                            (0, z.jsxs)(H, {
                              onClick: () => a(D.id),
                              children: [
                                `Pregătește ofertă`,
                                (0, z.jsx)(Ee, {}),
                              ],
                            }),
                            (0, z.jsx)(H, {
                              variant: `outline`,
                              onClick: () => o(s, D.id),
                              children: `Configurează formula`,
                            }),
                          ],
                        }),
                      ],
                    }),
                    (0, z.jsxs)(`aside`, {
                      className: `panel panel-pad cost-ai`,
                      children: [
                        (0, z.jsx)(`div`, {
                          className: `panel-title`,
                          children: (0, z.jsxs)(`h2`, {
                            children: [
                              (0, z.jsx)(mt, { size: 18 }),
                              `Analiza cu AI`,
                            ],
                          }),
                        }),
                        (0, z.jsx)(`p`, {
                          children: `Asistentul explică structura calculată și compară livrarea la camion cu livrarea la TIR.`,
                        }),
                        (0, z.jsx)(Q, {
                          label: `Ce vrei să verificăm?`,
                          children: (0, z.jsx)(Hy, {
                            value: v,
                            maxLength: 2e3,
                            onChange: (e) => y(e.target.value),
                            disabled: S,
                          }),
                        }),
                        (0, z.jsxs)(H, {
                          className: `w-full`,
                          disabled: S,
                          onClick: () => void ne(),
                          children: [
                            S
                              ? (0, z.jsx)(Ke, { className: `spin` })
                              : (0, z.jsx)(mt, {}),
                            S ? `Se analizează…` : `Analizează selecția`,
                          ],
                        }),
                        (0, z.jsx)(`p`, {
                          className: `help-text`,
                          children: `Trimitem către OpenAI doar selecția și costurile ei calculate. Conectarea se face din Asistent formule.`,
                        }),
                        w &&
                          (0, z.jsx)(`p`, {
                            className: `error-banner`,
                            role: `alert`,
                            children: w,
                          }),
                        b &&
                          (0, z.jsxs)(`div`, {
                            className: `ai-analysis-result`,
                            children: [
                              (0, z.jsx)(`p`, { children: b.summary }),
                              (0, z.jsx)(`ul`, {
                                children: b.observations.map((e, t) =>
                                  (0, z.jsx)(`li`, { children: e }, t),
                                ),
                              }),
                              b.questions.length > 0 &&
                                (0, z.jsxs)(z.Fragment, {
                                  children: [
                                    (0, z.jsx)(`b`, {
                                      children: `De clarificat`,
                                    }),
                                    (0, z.jsx)(`ul`, {
                                      children: b.questions.map((e, t) =>
                                        (0, z.jsx)(`li`, { children: e }, t),
                                      ),
                                    }),
                                  ],
                                }),
                            ],
                          }),
                      ],
                    }),
                  ],
                })
              : (0, z.jsxs)(`section`, {
                  className: `panel panel-pad`,
                  children: [
                    (0, z.jsxs)(`div`, {
                      className: `warning-block`,
                      children: [
                        (0, z.jsx)(gt, {}),
                        (0, z.jsx)(`h2`, {
                          children: `Completează costurile pentru a vedea ponderile`,
                        }),
                        (0, z.jsx)(`p`, { children: O?.error }),
                      ],
                    }),
                    (0, z.jsxs)(H, {
                      variant: `outline`,
                      onClick: () => o(s, D.id),
                      children: [
                        `Deschide asistentul formulei`,
                        (0, z.jsx)(Ee, {}),
                      ],
                    }),
                  ],
                }),
          ],
        }),
    ],
  });
}
var Lx = [
    { value: `pet`, label: `Preformă + suflare PET` },
    { value: `injection`, label: `Granule HDPE + injecție` },
    { value: `hdpe`, label: `Polietilenă + extrudare-suflare` },
    { value: `film`, label: `Granule + folie / saci` },
    { value: `purchase`, label: `Produs finit cumpărat` },
  ],
  Rx = {
    pet: `pet`,
    jars: `pet`,
    closures: `injection`,
    hdpe: `hdpe`,
    film: `film`,
    dosing: `purchase`,
  },
  zx = {
    pet: `Preformă PET`,
    jars: `Preformă borcan PET`,
    closures: `HDPE`,
    hdpe: `Polietilenă`,
    film: `Polietilenă`,
    dosing: `Produs cumpărat`,
  },
  Bx = {
    pet: `Pornesc de la preforma cumpărată, cu rebuturile și transportul ei. Adaug salariile, bonurile, energia utilajului, indirectele de producție și ambalarea. Aplic indirectele generale și profitul ca adaosuri adunate la aceeași bază.`,
    jars: `Borcanul include mereu capacul. Adun preforma cu rebuturi și transport, producția, ambalarea și capacul. La acest total aplic indirectele generale și profitul ca procente adunate.`,
    closures: `Fabricăm capace prin injecție din granule HDPE. Adun materialul cu rebuturi, salariile, bonurile de masă, energia, indirectele de producție și ambalarea. Aplic apoi indirectele generale și profitul ca procente adunate la aceeași bază.`,
    hdpe: `Fabricăm flacoane din polietilenă prin extrudare-suflare. Prețul de bază cuprinde granulele cu rebuturi, salariile, bonurile, energia utilajului, indirectele de producție și ambalarea. Aplic indirectele generale și profitul ca procente adunate.`,
    film: `Folia se produce din granule de polietilenă și se ofertează la kilogram. Adun materia primă cu rebuturile, producția și ambalarea. Aplic indirectele generale și profitul ca procente adunate la acest total.`,
    dosing: `Pompițele și triggerele sunt cumpărate ca produse finite. Costul de bază este prețul de achiziție. Adaosul comercial se aplică ulterior din politica de client.`,
  };
function Vx() {
  let [e, t] = (0, _.useState)(null),
    [n, r] = (0, _.useState)(``),
    [i, a] = (0, _.useState)(!1),
    [o, s] = (0, _.useState)(``),
    c = () =>
      bh(`ai/settings`)
        .then(t)
        .catch((e) => s(e.message));
  (0, _.useEffect)(() => {
    c();
  }, []);
  async function l(t = !1) {
    (a(!0), s(``));
    try {
      (await bh(`ai/settings`, {
        model: e?.model || `gpt-5-mini`,
        apiKey: n,
        remove: t,
      }),
        r(``),
        await c(),
        F.success(
          t
            ? `Conexiunea AI a fost eliminată.`
            : `Conexiunea AI a fost salvată.`,
        ));
    } catch (e) {
      s(e.message);
    } finally {
      a(!1);
    }
  }
  return (0, z.jsxs)(`details`, {
    className: `panel ai-connection`,
    children: [
      (0, z.jsxs)(`summary`, {
        children: [
          (0, z.jsx)(We, { size: 16 }),
          `Conectare AI `,
          (0, z.jsx)(`span`, {
            className: `status-pill ` + (e?.configured ? `green` : `amber`),
            children: e?.configured ? `Configurată` : `De configurat`,
          }),
        ],
      }),
      (0, z.jsxs)(`div`, {
        className: `panel-pad`,
        children: [
          (0, z.jsx)(`p`, {
            children: `Conectează contul API OpenAI al companiei. AI necesită internet și utilizarea API este facturată de furnizor. Calculul prețurilor și ofertele funcționează și fără AI.`,
          }),
          (0, z.jsxs)(`div`, {
            className: `form-grid`,
            children: [
              (0, z.jsx)(Q, {
                label: `Cheie API OpenAI`,
                hint: e?.configured
                  ? `Lasă gol pentru a păstra cheia existentă.`
                  : `Cheia rămâne în setările protejate ale aplicației.`,
                children: (0, z.jsx)(Hy, {
                  type: `password`,
                  autoComplete: `off`,
                  value: n,
                  onChange: (e) => r(e.target.value),
                  placeholder: `Introdu cheia API`,
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Model AI`,
                children: (0, z.jsx)(Hy, {
                  value: e?.model || `gpt-5-mini`,
                  onChange: (e) =>
                    t((t) => ({
                      ...t,
                      configured: !!t?.configured,
                      model: e.target.value,
                    })),
                }),
              }),
            ],
          }),
          o && (0, z.jsx)(`p`, { className: `error-banner`, children: o }),
          (0, z.jsxs)(`div`, {
            className: `row-actions`,
            children: [
              (0, z.jsxs)(H, {
                disabled: i || (!n && !e?.configured),
                onClick: () => void l(),
                children: [
                  i
                    ? (0, z.jsx)(Ke, { className: `spin` })
                    : (0, z.jsx)(ke, {}),
                  `Salvează conectarea`,
                ],
              }),
              e?.configured &&
                (0, z.jsx)(H, {
                  variant: `outline`,
                  disabled: i,
                  onClick: () => void l(!0),
                  children: `Deconectează AI`,
                }),
            ],
          }),
        ],
      }),
    ],
  });
}
function Hx({ state: e, edit: t, locked: n, initial: r }) {
  let [i, a] = (0, _.useState)(r?.family || `pet`),
    [o, s] = (0, _.useState)(r?.productId || `category`),
    [c, l] = (0, _.useState)(``),
    [u, d] = (0, _.useState)(null),
    [f, p] = (0, _.useState)(!1),
    [m, h] = (0, _.useState)(``),
    [g, v] = (0, _.useState)(!1),
    [y, b] = (0, _.useState)(``),
    [x, S] = (0, _.useState)(null),
    [C, w] = (0, _.useState)(`pet`),
    T = e.categories[i],
    E = e.products.find((e) => e.id === o && e.family === i),
    D = E || T;
  function O(t, n = `category`) {
    (a(t), s(n), d(null), l(``), h(``), v(!1));
    let r = e.products.find((e) => e.id === n),
      i = e.categories[t];
    (S(r?.materialEurKg ?? i.materialEurKg), w(r?.model || Rx[t]));
  }
  (0, _.useEffect)(() => {
    O(r?.family || `pet`, r?.productId || `category`);
  }, [r]);
  let ee = e.products.filter((e) => (E ? e.id === E.id : e.family === i)),
    te = e.products.filter(
      (e) => e.family === i && (e.formula || e.model),
    ).length,
    k = (0, _.useMemo)(() => {
      if (!u) return null;
      try {
        bv(u.formula, u.inputs, i === `jars`);
        let t = structuredClone(e);
        return (
          A(t, u),
          {
            rows: ee.map((n) => ({
              id: n.id,
              name: Py(n),
              before: yy(e, n),
              after: yy(
                t,
                t.products.find((e) => e.id === n.id),
              ),
            })),
            error: ``,
          }
        );
      } catch (e) {
        return { rows: [], error: e.message };
      }
    }, [u, e, x, i, o]);
  function A(e, t) {
    let n = E ? e.products.find((e) => e.id === E.id) : e.categories[i];
    ((n.formula = t.formula),
      (n.model = t.model),
      (n.formulaInputs = t.inputs),
      (n.formulaDescription = c || t.explanation),
      (n.materialName = t.materialName),
      (n.materialEurKg = x));
    for (let t of e.products)
      (E ? t.id === E.id : t.family === i) && (t.reviewed = !1);
  }
  async function j() {
    (p(!0), h(``), v(!1));
    try {
      let t = await bh(`ai/formula`, {
        state: e,
        family: i,
        productId: E?.id,
        description:
          c +
          `
Modelul ales: ` +
          Lx.find((e) => e.value === C)?.label,
      });
      (d(t), w(t.model), b(`Propunere AI`));
    } catch (e) {
      h(e.message);
    } finally {
      p(!1);
    }
  }
  function M() {
    (d({
      model: C,
      formula:
        C === `purchase`
          ? i === `jars`
            ? `material + capac`
            : `material`
          : `(material + productie + ambalare${i === `jars` ? ` + capac` : ``}) * (1 + indirecte + profit)`,
      materialName: zx[i],
      explanation: `Model standard: costurile se adună; indirectele generale și profitul se aplică la aceeași bază. Adaosul comercial, livrarea și TVA se calculează ulterior.`,
      inputs: yv(T, E || {}),
      questions: [],
      warnings: [],
    }),
      b(`Model standard · fără AI`),
      v(!1),
      h(``));
  }
  return (0, z.jsxs)(z.Fragment, {
    children: [
      (0, z.jsx)(Vx, {}),
      (0, z.jsx)(`div`, {
        className: `family-wizard-tabs`,
        children: Object.entries(gh).map(([e, t]) =>
          (0, z.jsxs)(
            `button`,
            {
              className: i === e ? `active` : ``,
              disabled: f,
              onClick: () => O(e),
              children: [(0, z.jsx)(Qe, { size: 16 }), t],
            },
            e,
          ),
        ),
      }),
      (0, z.jsxs)(`section`, {
        className: `panel panel-pad formula-wizard`,
        children: [
          (0, z.jsxs)(`div`, {
            className: `wizard-step`,
            children: [
              (0, z.jsx)(`span`, { children: `1` }),
              (0, z.jsxs)(`div`, {
                children: [
                  (0, z.jsx)(`h2`, { children: `Unde aplicăm formula?` }),
                  (0, z.jsx)(`p`, {
                    children: `O regulă comună pentru familie sau o excepție pentru un produs.`,
                  }),
                ],
              }),
            ],
          }),
          (0, z.jsxs)(`div`, {
            className: `form-grid`,
            children: [
              (0, z.jsx)(Q, {
                label: `Aplicare`,
                children: (0, z.jsx)(Z, {
                  label: `Aplicarea formulei`,
                  disabled: f,
                  value: o,
                  onChange: (e) => O(i, e),
                  options: [
                    { value: `category`, label: `Toată familia · ` + gh[i] },
                    ...e.products
                      .filter((e) => e.family === i)
                      .map((e) => ({ value: e.id, label: Py(e) })),
                  ],
                }),
              }),
              (0, z.jsx)(Q, {
                label: `Procesul de fabricație`,
                children: (0, z.jsx)(Z, {
                  label: `Proces de fabricație`,
                  disabled: f,
                  value: C,
                  onChange: (e) => {
                    (w(e), d(null));
                  },
                  options: Lx,
                }),
              }),
              ![`pet`, `purchase`].includes(C) &&
                (0, z.jsx)(Q, {
                  label: `Materie primă comună`,
                  hint: `Valoarea se salvează în ediția de costuri.`,
                  children: (0, z.jsx)($, {
                    unit: `€ / kg`,
                    value: x,
                    onChange: (e) => {
                      (S(e), v(!1));
                    },
                    disabled: n,
                  }),
                }),
            ],
          }),
          (0, z.jsxs)(`p`, {
            className: `subtle-note`,
            children: [
              `Formula actuală: `,
              (0, z.jsx)(`code`, { children: E?.formula || T.formula }),
            ],
          }),
          D.formulaDescription &&
            (0, z.jsxs)(`details`, {
              className: `subtle-note`,
              children: [
                (0, z.jsx)(`summary`, {
                  children: `Descrierea formulei salvate`,
                }),
                D.formulaDescription,
              ],
            }),
          !E &&
            te > 0 &&
            (0, z.jsxs)(`p`, {
              className: `info-note`,
              children: [
                te,
                ` produse au formule sau modele proprii. Aceste excepții se păstrează; le poți configura individual.`,
              ],
            }),
          (0, z.jsxs)(`div`, {
            className: `wizard-step`,
            children: [
              (0, z.jsx)(`span`, { children: `2` }),
              (0, z.jsxs)(`div`, {
                children: [
                  (0, z.jsx)(`h2`, {
                    children: `Descrie cum se formează costul`,
                  }),
                  (0, z.jsx)(`p`, {
                    children: `Spune ce adunăm, unde aplicăm procentele și ce unități folosim.`,
                  }),
                ],
              }),
            ],
          }),
          (0, z.jsx)(Q, {
            label: `Descriere pentru asistent`,
            children: (0, z.jsx)(nb, {
              className: `formula-description`,
              disabled: n || f,
              value: c,
              maxLength: 5800,
              onChange: (e) => {
                (l(e.target.value), d(null), v(!1));
              },
              placeholder: Bx[i],
            }),
          }),
          (0, z.jsxs)(`div`, {
            className: `row-actions`,
            children: [
              (0, z.jsx)(H, {
                variant: `ghost`,
                disabled: n || f,
                onClick: () => {
                  (l(Bx[i]), d(null));
                },
                children: `Folosește exemplul familiei`,
              }),
              (0, z.jsxs)(H, {
                disabled: n || f || c.trim().length < 10,
                onClick: () => void j(),
                children: [
                  f
                    ? (0, z.jsx)(Ke, { className: `spin` })
                    : (0, z.jsx)(mt, {}),
                  f ? `Asistentul analizează…` : `Propune formula cu AI`,
                ],
              }),
              (0, z.jsx)(H, {
                variant: `outline`,
                disabled: n || f,
                onClick: M,
                children: `Pornește de la modelul standard`,
              }),
            ],
          }),
          (0, z.jsx)(`p`, {
            className: `help-text`,
            children: `La solicitarea AI trimitem descrierea, formula și parametrii suplimentari ai selecției către OpenAI. Nu trimitem ofertele clienților sau lista furnizorilor.`,
          }),
          m &&
            (0, z.jsx)(`div`, {
              className: `error-banner`,
              role: `alert`,
              children: m,
            }),
          u &&
            (0, z.jsxs)(`div`, {
              className: `wizard-review`,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `wizard-step`,
                  children: [
                    (0, z.jsx)(`span`, { children: `3` }),
                    (0, z.jsxs)(`div`, {
                      children: [
                        (0, z.jsx)(`h2`, { children: `Verifică și aplică` }),
                        (0, z.jsxs)(`p`, {
                          children: [
                            y,
                            ` · `,
                            Lx.find((e) => e.value === u.model)?.label,
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                (0, z.jsx)(`p`, { children: u.explanation }),
                u.questions.length > 0 &&
                  (0, z.jsxs)(`div`, {
                    className: `info-note`,
                    children: [
                      (0, z.jsx)(`b`, {
                        children: `Asistentul are nevoie de clarificări`,
                      }),
                      (0, z.jsx)(`ul`, {
                        children: u.questions.map((e, t) =>
                          (0, z.jsx)(`li`, { children: e }, t),
                        ),
                      }),
                      (0, z.jsx)(`p`, {
                        children: `Completează descrierea cu răspunsurile și solicită o nouă propunere.`,
                      }),
                    ],
                  }),
                u.warnings.length > 0 &&
                  (0, z.jsx)(`div`, {
                    className: `info-note`,
                    children: u.warnings.map((e, t) =>
                      (0, z.jsx)(`p`, { children: e }, t),
                    ),
                  }),
                (0, z.jsx)(Q, {
                  label: `Formula propusă · lei / UM`,
                  children: (0, z.jsx)(nb, {
                    value: u.formula,
                    onChange: (e) => {
                      (d({ ...u, formula: e.target.value }), v(!1));
                    },
                    disabled: n,
                  }),
                }),
                (0, z.jsx)(Q, {
                  label: `Denumirea materiei prime`,
                  children: (0, z.jsx)(Hy, {
                    value: u.materialName,
                    onChange: (e) => {
                      (d({ ...u, materialName: e.target.value }), v(!1));
                    },
                    disabled: n,
                  }),
                }),
                u.inputs.length > 0 &&
                  (0, z.jsx)(`div`, {
                    className: `form-grid`,
                    children: u.inputs.map((t, r) =>
                      (0, z.jsx)(
                        Q,
                        {
                          label: t.label,
                          hint: t.key,
                          children: (0, z.jsx)($, {
                            unit:
                              `lei / ` +
                              (o === `category`
                                ? `UM`
                                : e.products.find((e) => e.id === o)?.unit ||
                                  `UM`),
                            value: t.value,
                            disabled: n,
                            onChange: (e) => {
                              (d({
                                ...u,
                                inputs: u.inputs.map((t, n) =>
                                  r === n ? { ...t, value: e } : t,
                                ),
                              }),
                                v(!1));
                            },
                          }),
                        },
                        t.key,
                      ),
                    ),
                  }),
                k?.error
                  ? (0, z.jsx)(`p`, {
                      className: `error-banner`,
                      children: k.error,
                    })
                  : (0, z.jsxs)(z.Fragment, {
                      children: [
                        (0, z.jsxs)(`div`, {
                          className: `panel-title`,
                          children: [
                            (0, z.jsx)(`h3`, {
                              children: `Impact înainte de aplicare`,
                            }),
                            (0, z.jsxs)(`span`, {
                              children: [k?.rows.length, ` produse afectate`],
                            }),
                          ],
                        }),
                        k?.rows.length
                          ? (0, z.jsxs)(Mh, {
                              children: [
                                (0, z.jsx)(Nh, {
                                  children: (0, z.jsxs)(W, {
                                    children: [
                                      (0, z.jsx)(G, { children: `Produs` }),
                                      (0, z.jsx)(G, {
                                        className: `num`,
                                        children: `Cost actual`,
                                      }),
                                      (0, z.jsx)(G, {
                                        className: `num`,
                                        children: `Cost propus`,
                                      }),
                                    ],
                                  }),
                                }),
                                (0, z.jsx)(Ph, {
                                  children: k.rows
                                    .slice(0, 12)
                                    .map((e) =>
                                      (0, z.jsxs)(
                                        W,
                                        {
                                          children: [
                                            (0, z.jsx)(K, { children: e.name }),
                                            (0, z.jsx)(K, {
                                              className: `num`,
                                              children: e.before.ok
                                                ? _h(e.before.base)
                                                : `De completat`,
                                            }),
                                            (0, z.jsx)(K, {
                                              className: `num`,
                                              children: e.after.ok
                                                ? _h(e.after.base)
                                                : (0, z.jsx)(`span`, {
                                                    className: `unavailable`,
                                                    title: e.after.error,
                                                    children: e.after.error,
                                                  }),
                                            }),
                                          ],
                                        },
                                        e.id,
                                      ),
                                    ),
                                }),
                              ],
                            })
                          : (0, z.jsx)(`p`, {
                              className: `subtle-note`,
                              children: `Formula familiei va fi folosită de produsele noi sau de cele care preiau modelul familiei.`,
                            }),
                        k &&
                          k.rows.length > 12 &&
                          (0, z.jsxs)(`p`, {
                            className: `help-text`,
                            children: [
                              `Primele 12 din `,
                              k.rows.length,
                              ` produse. Toate produsele afectate trebuie reverificate.`,
                            ],
                          }),
                      ],
                    }),
                (0, z.jsxs)(`label`, {
                  className: `check-label`,
                  children: [
                    (0, z.jsx)(jh, {
                      checked: g,
                      disabled: n || !!k?.error || u.questions.length > 0,
                      onCheckedChange: (e) => v(e === !0),
                    }),
                    `Am verificat formula, unitățile și efectul asupra produselor.`,
                  ],
                }),
                (0, z.jsxs)(H, {
                  disabled: n || !g || !!k?.error || u.questions.length > 0,
                  onClick: () => {
                    (t((e) => A(e, u)),
                      d(null),
                      v(!1),
                      F.success(
                        `Formula a fost aplicată în ciornă. Salvează ediția și reverifică produsele.`,
                      ));
                  },
                  children: [(0, z.jsx)(ke, {}), `Aplică în ediția în lucru`],
                }),
              ],
            }),
        ],
      }),
    ],
  });
}
function Ux({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `empty`,
    className: hm(
      `flex min-w-0 flex-1 flex-col items-center justify-center gap-6 rounded-lg border-dashed p-6 text-center text-balance md:p-12`,
      e,
    ),
    ...t,
  });
}
var Wx = `0.31.0`;
function Gx({ compact: e = !1 }) {
  return (0, z.jsxs)(`span`, {
    className: e ? `app-version app-version-mobile` : `app-version`,
    "aria-label": `Versiunea aplicației ${Wx}`,
    children: [
      (0, z.jsx)(`span`, { children: `Versiune aplicație` }),
      (0, z.jsxs)(`b`, { children: [`v`, Wx] }),
    ],
  });
}
var Kx = 768;
function qx() {
  let [e, t] = _.useState(void 0);
  return (
    _.useEffect(() => {
      let e = window.matchMedia(`(max-width: ${Kx - 1}px)`),
        n = () => {
          t(window.innerWidth < Kx);
        };
      return (
        e.addEventListener(`change`, n),
        t(window.innerWidth < Kx),
        () => e.removeEventListener(`change`, n)
      );
    }, []),
    !!e
  );
}
function Jx({ ...e }) {
  return (0, z.jsx)(_a, { "data-slot": `sheet`, ...e });
}
function Yx({ ...e }) {
  return (0, z.jsx)(Ca, { "data-slot": `sheet-portal`, ...e });
}
function Xx({ className: e, ...t }) {
  return (0, z.jsx)(Ta, {
    "data-slot": `sheet-overlay`,
    className: hm(
      `fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0`,
      e,
    ),
    ...t,
  });
}
function Zx({
  className: e,
  children: t,
  side: n = `right`,
  showCloseButton: r = !0,
  ...i
}) {
  return (0, z.jsxs)(Yx, {
    children: [
      (0, z.jsx)(Xx, {}),
      (0, z.jsxs)(ka, {
        "data-slot": `sheet-content`,
        className: hm(
          `fixed z-50 flex flex-col gap-4 bg-background shadow-lg transition ease-in-out data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:duration-500`,
          n === `right` &&
            `inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm`,
          n === `left` &&
            `inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm`,
          n === `top` &&
            `inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top`,
          n === `bottom` &&
            `inset-x-0 bottom-0 h-auto border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom`,
          e,
        ),
        ...i,
        children: [
          t,
          r &&
            (0, z.jsxs)(Ra, {
              className: `absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-secondary`,
              children: [
                (0, z.jsx)(bt, { className: `size-4` }),
                (0, z.jsx)(`span`, {
                  className: `sr-only`,
                  children: `Închide`,
                }),
              ],
            }),
        ],
      }),
    ],
  });
}
function Qx({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `sheet-header`,
    className: hm(`flex flex-col gap-1.5 p-4`, e),
    ...t,
  });
}
function $x({ className: e, ...t }) {
  return (0, z.jsx)(Pa, {
    "data-slot": `sheet-title`,
    className: hm(`font-semibold text-foreground`, e),
    ...t,
  });
}
function eS({ className: e, ...t }) {
  return (0, z.jsx)(Ia, {
    "data-slot": `sheet-description`,
    className: hm(`text-sm text-muted-foreground`, e),
    ...t,
  });
}
function tS({ delayDuration: e = 0, ...t }) {
  return (0, z.jsx)(Ff, {
    "data-slot": `tooltip-provider`,
    delayDuration: e,
    ...t,
  });
}
function nS({ ...e }) {
  return (0, z.jsx)(If, { "data-slot": `tooltip`, ...e });
}
function rS({ ...e }) {
  return (0, z.jsx)(Lf, { "data-slot": `tooltip-trigger`, ...e });
}
function iS({ className: e, sideOffset: t = 0, children: n, ...r }) {
  return (0, z.jsx)(Rf, {
    children: (0, z.jsxs)(zf, {
      "data-slot": `tooltip-content`,
      sideOffset: t,
      className: hm(
        `z-50 w-fit origin-(--radix-tooltip-content-transform-origin) animate-in rounded-md bg-foreground px-3 py-1.5 text-xs text-balance text-background fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95`,
        e,
      ),
      ...r,
      children: [
        n,
        (0, z.jsx)(Bf, {
          className: `z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground`,
        }),
      ],
    }),
  });
}
var aS = `sidebar_state`,
  oS = 3600 * 24 * 7,
  sS = `16rem`,
  cS = `18rem`,
  lS = `3rem`,
  uS = `b`,
  dS = _.createContext(null);
function fS() {
  let e = _.useContext(dS);
  if (!e) throw Error(`useSidebar must be used within a SidebarProvider.`);
  return e;
}
function pS({
  defaultOpen: e = !0,
  open: t,
  onOpenChange: n,
  className: r,
  style: i,
  children: a,
  ...o
}) {
  let s = qx(),
    [c, l] = _.useState(!1),
    [u, d] = _.useState(e),
    f = t ?? u,
    p = _.useCallback(
      (e) => {
        let t = typeof e == `function` ? e(f) : e;
        (n ? n(t) : d(t),
          (document.cookie = `${aS}=${t}; path=/; max-age=${oS}`));
      },
      [n, f],
    ),
    m = _.useCallback(() => (s ? l((e) => !e) : p((e) => !e)), [s, p, l]);
  _.useEffect(() => {
    let e = (e) => {
      e.key === uS && (e.metaKey || e.ctrlKey) && (e.preventDefault(), m());
    };
    return (
      window.addEventListener(`keydown`, e),
      () => window.removeEventListener(`keydown`, e)
    );
  }, [m]);
  let h = f ? `expanded` : `collapsed`,
    g = _.useMemo(
      () => ({
        state: h,
        open: f,
        setOpen: p,
        isMobile: s,
        openMobile: c,
        setOpenMobile: l,
        toggleSidebar: m,
      }),
      [h, f, p, s, c, l, m],
    );
  return (0, z.jsx)(dS.Provider, {
    value: g,
    children: (0, z.jsx)(tS, {
      delayDuration: 0,
      children: (0, z.jsx)(`div`, {
        "data-slot": `sidebar-wrapper`,
        style: { "--sidebar-width": sS, "--sidebar-width-icon": lS, ...i },
        className: hm(
          `group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar`,
          r,
        ),
        ...o,
        children: a,
      }),
    }),
  });
}
function mS({
  side: e = `left`,
  variant: t = `sidebar`,
  collapsible: n = `offcanvas`,
  className: r,
  children: i,
  ...a
}) {
  let { isMobile: o, state: s, openMobile: c, setOpenMobile: l } = fS();
  return n === `none`
    ? (0, z.jsx)(`div`, {
        "data-slot": `sidebar`,
        className: hm(
          `flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground`,
          r,
        ),
        ...a,
        children: i,
      })
    : o
      ? (0, z.jsx)(Jx, {
          open: c,
          onOpenChange: l,
          ...a,
          children: (0, z.jsxs)(Zx, {
            "data-sidebar": `sidebar`,
            "data-slot": `sidebar`,
            "data-mobile": `true`,
            className: `w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden`,
            style: { "--sidebar-width": cS },
            side: e,
            children: [
              (0, z.jsxs)(Qx, {
                className: `sr-only`,
                children: [
                  (0, z.jsx)($x, { children: `Sidebar` }),
                  (0, z.jsx)(eS, { children: `Displays the mobile sidebar.` }),
                ],
              }),
              (0, z.jsx)(`div`, {
                className: `flex h-full w-full flex-col`,
                children: i,
              }),
            ],
          }),
        })
      : (0, z.jsxs)(`div`, {
          className: `group peer hidden text-sidebar-foreground md:block`,
          "data-state": s,
          "data-collapsible": s === `collapsed` ? n : ``,
          "data-variant": t,
          "data-side": e,
          "data-slot": `sidebar`,
          children: [
            (0, z.jsx)(`div`, {
              "data-slot": `sidebar-gap`,
              className: hm(
                `relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear`,
                `group-data-[collapsible=offcanvas]:w-0`,
                `group-data-[side=right]:rotate-180`,
                t === `floating` || t === `inset`
                  ? `group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]`
                  : `group-data-[collapsible=icon]:w-(--sidebar-width-icon)`,
              ),
            }),
            (0, z.jsx)(`div`, {
              "data-slot": `sidebar-container`,
              className: hm(
                `fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear md:flex`,
                e === `left`
                  ? `left-0 group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)]`
                  : `right-0 group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]`,
                t === `floating` || t === `inset`
                  ? `p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]`
                  : `group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l`,
                r,
              ),
              ...a,
              children: (0, z.jsx)(`div`, {
                "data-sidebar": `sidebar`,
                "data-slot": `sidebar-inner`,
                className: `flex h-full w-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:border group-data-[variant=floating]:border-sidebar-border group-data-[variant=floating]:shadow-sm`,
                children: i,
              }),
            }),
          ],
        });
}
function hS({ className: e, onClick: t, ...n }) {
  let { toggleSidebar: r } = fS();
  return (0, z.jsxs)(H, {
    "data-sidebar": `trigger`,
    "data-slot": `sidebar-trigger`,
    variant: `ghost`,
    size: `icon`,
    className: hm(`size-7`, e),
    onClick: (e) => {
      (t?.(e), r());
    },
    ...n,
    children: [
      (0, z.jsx)($e, {}),
      (0, z.jsx)(`span`, {
        className: `sr-only`,
        children: `Deschide sau închide meniul`,
      }),
    ],
  });
}
function gS({ className: e, ...t }) {
  return (0, z.jsx)(`main`, {
    "data-slot": `sidebar-inset`,
    className: hm(
      `relative flex w-full flex-1 flex-col bg-background`,
      `md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2`,
      e,
    ),
    ...t,
  });
}
function _S({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `sidebar-header`,
    "data-sidebar": `header`,
    className: hm(`flex flex-col gap-2 p-2`, e),
    ...t,
  });
}
function vS({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `sidebar-footer`,
    "data-sidebar": `footer`,
    className: hm(`flex flex-col gap-2 p-2`, e),
    ...t,
  });
}
function yS({ className: e, ...t }) {
  return (0, z.jsx)(`div`, {
    "data-slot": `sidebar-content`,
    "data-sidebar": `content`,
    className: hm(
      `flex min-h-0 flex-1 flex-col gap-2 overflow-auto group-data-[collapsible=icon]:overflow-hidden`,
      e,
    ),
    ...t,
  });
}
function bS({ className: e, ...t }) {
  return (0, z.jsx)(`ul`, {
    "data-slot": `sidebar-menu`,
    "data-sidebar": `menu`,
    className: hm(`flex w-full min-w-0 flex-col gap-1`, e),
    ...t,
  });
}
function xS({ className: e, ...t }) {
  return (0, z.jsx)(`li`, {
    "data-slot": `sidebar-menu-item`,
    "data-sidebar": `menu-item`,
    className: hm(`group/menu-item relative`, e),
    ...t,
  });
}
var SS = vm(
  `peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-[state=open]:hover:bg-sidebar-accent data-[state=open]:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0`,
  {
    variants: {
      variant: {
        default: `hover:bg-sidebar-accent hover:text-sidebar-accent-foreground`,
        outline: `bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]`,
      },
      size: {
        default: `h-8 text-sm`,
        sm: `h-7 text-xs`,
        lg: `h-12 text-sm group-data-[collapsible=icon]:p-0!`,
      },
    },
    defaultVariants: { variant: `default`, size: `default` },
  },
);
function CS({
  asChild: e = !1,
  isActive: t = !1,
  variant: n = `default`,
  size: r = `default`,
  tooltip: i,
  className: a,
  ...o
}) {
  let s = e ? At : `button`,
    { isMobile: c, state: l } = fS(),
    u = (0, z.jsx)(s, {
      "data-slot": `sidebar-menu-button`,
      "data-sidebar": `menu-button`,
      "data-size": r,
      "data-active": t,
      className: hm(SS({ variant: n, size: r }), a),
      ...o,
    });
  return i
    ? (typeof i == `string` && (i = { children: i }),
      (0, z.jsxs)(nS, {
        children: [
          (0, z.jsx)(rS, { asChild: !0, children: u }),
          (0, z.jsx)(iS, {
            side: `right`,
            align: `center`,
            hidden: l !== `collapsed` || c,
            ...i,
          }),
        ],
      }))
    : u;
}
var wS = (e, t, n, r, i, a, o, s) => {
    let c = document.documentElement,
      l = [`light`, `dark`];
    function u(t) {
      ((Array.isArray(e) ? e : [e]).forEach((e) => {
        let n = e === `class`,
          r = n && a ? i.map((e) => a[e] || e) : i;
        n
          ? (c.classList.remove(...r), c.classList.add(a && a[t] ? a[t] : t))
          : c.setAttribute(e, t);
      }),
        d(t));
    }
    function d(e) {
      s && l.includes(e) && (c.style.colorScheme = e);
    }
    function f() {
      return window.matchMedia(`(prefers-color-scheme: dark)`).matches
        ? `dark`
        : `light`;
    }
    if (r) u(r);
    else
      try {
        let e = localStorage.getItem(t) || n;
        u(o && e === `system` ? f() : e);
      } catch {}
  },
  TS = _.createContext(void 0),
  ES = { setTheme: (e) => {}, themes: [] },
  DS = () => _.useContext(TS) ?? ES;
_.memo(
  ({
    forcedTheme: e,
    storageKey: t,
    attribute: n,
    enableSystem: r,
    enableColorScheme: i,
    defaultTheme: a,
    value: o,
    themes: s,
    nonce: c,
    scriptProps: l,
  }) => {
    let u = JSON.stringify([n, t, a, e, s, o, r, i]).slice(1, -1);
    return _.createElement(`script`, {
      ...l,
      suppressHydrationWarning: !0,
      nonce: typeof window > `u` ? c : ``,
      dangerouslySetInnerHTML: { __html: `(${wS.toString()})(${u})` },
    });
  },
);
var OS = ({ ...e }) => {
    let { theme: t = `system` } = DS();
    return (0, z.jsx)(me, {
      theme: t,
      className: `toaster group`,
      icons: {
        success: (0, z.jsx)(Ne, { className: `size-4` }),
        info: (0, z.jsx)(Ue, { className: `size-4` }),
        warning: (0, z.jsx)(gt, { className: `size-4` }),
        error: (0, z.jsx)(Ze, { className: `size-4` }),
        loading: (0, z.jsx)(Ke, { className: `size-4 animate-spin` }),
      },
      style: {
        "--normal-bg": `var(--popover)`,
        "--normal-text": `var(--popover-foreground)`,
        "--normal-border": `var(--border)`,
        "--border-radius": `var(--radius)`,
      },
      ...e,
    });
  },
  kS = bh,
  AS = (e) => new Date(e).toLocaleDateString(`ro-RO`),
  jS = [
    { id: `overview`, label: `Privire de ansamblu`, icon: He, admin: !0 },
    { id: `expenses`, label: `Cheltuieli`, icon: Fe, admin: !0 },
    { id: `preforms`, label: `Preforme & furnizori`, icon: _t, admin: !0 },
    { id: `packaging`, label: `Ambalare`, icon: Qe, admin: !0 },
    { id: `flexible`, label: `Ambalaje flexibile`, icon: Ge, admin: !0 },
    { id: `machines`, label: `Utilaje`, icon: Be, admin: !0 },
    { id: `costs`, label: `Produse`, icon: Qe, admin: !0 },
    { id: `policies`, label: `Politici comerciale`, icon: pt, admin: !0 },
    { id: `analysis`, label: `Ponderea cheltuielilor`, icon: Oe, admin: !0 },
    { id: `formulas`, label: `Asistent formule`, icon: mt, admin: !0 },
    { id: `versions`, label: `Versiuni & istoric`, icon: at, admin: !0 },
    { id: `transfer`, label: `Export & import`, icon: Le, admin: !0 },
    { id: `assistant`, label: `Asistent ofertare`, icon: mt },
    { id: `catalog`, label: `Prețuri & ofertare`, icon: Ve },
    { id: `offers`, label: `Oferte salvate`, icon: Te },
    { id: `team`, label: `Echipă & acces`, icon: yt, admin: !0 },
    { id: `email`, label: `E-mail & documente`, icon: Ye, admin: !0 },
  ];
function MS() {
  let [e, t] = (0, _.useState)(null),
    [n, r] = (0, _.useState)(!1),
    [i, a] = (0, _.useState)(null),
    [o, s] = (0, _.useState)(null),
    [c, l] = (0, _.useState)(`overview`),
    [u, d] = (0, _.useState)(!1),
    [f, p] = (0, _.useState)({
      county: `vrancea`,
      segment: `distributor`,
      delivery: `exw`,
      quantity: 1e3,
    }),
    [m, h] = (0, _.useState)(``),
    [g, v] = (0, _.useState)(!1),
    [y, b] = (0, _.useState)(``),
    [x, S] = (0, _.useState)(!1),
    [C, w] = (0, _.useState)(`all`),
    [T, E] = (0, _.useState)(``),
    [D, O] = (0, _.useState)({}),
    [ee, te] = (0, _.useState)(``),
    [k, A] = (0, _.useState)(`Listă de prețuri`),
    [j, M] = (0, _.useState)(``),
    [N, P] = (0, _.useState)(
      new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
    ),
    [ne, re] = (0, _.useState)(null),
    [ie, ae] = (0, _.useState)(null),
    [I, L] = (0, _.useState)(null),
    [oe, se] = (0, _.useState)(``),
    [ce, le] = (0, _.useState)(``),
    [ue, de] = (0, _.useState)(!1),
    [fe, pe] = (0, _.useState)(null),
    [me, he] = (0, _.useState)(null),
    [ge, _e] = (0, _.useState)(`general`),
    [ve, ye] = (0, _.useState)(0),
    [be, xe] = (0, _.useState)(!1),
    [Se, Ce] = (0, _.useState)(1),
    [R, we] = (0, _.useState)({ family: `pet` }),
    [Oe, ke] = (0, _.useState)({}),
    [Ae, Me] = (0, _.useState)(``),
    [Pe, Fe] = (0, _.useState)({}),
    [Le, Re] = (0, _.useState)(!1),
    [ze, Be] = (0, _.useState)({}),
    [He, Ue] = (0, _.useState)(Tb),
    We = (e, t) => Ue((n) => ({ ...n, [e]: t })),
    [Ye, Xe] = (0, _.useState)({
      username: ``,
      password: ``,
      name: ``,
      token: ``,
    }),
    [Ze, Qe] = (0, _.useState)({
      username: ``,
      password: ``,
      name: ``,
      role: `agent`,
    }),
    [$e, et] = (0, _.useState)({ id: ``, name: ``, password: `` }),
    [tt, nt] = (0, _.useState)({ name: ``, family: `pet`, unit: `buc` }),
    it = (0, _.useRef)(!0),
    ot = (0, _.useRef)(``),
    ct = (0, _.useRef)(!1);
  ct.current = x;
  let lt = (0, _.useRef)(``),
    ft = (0, _.useRef)(0),
    pt = (0, _.useRef)(new Set()),
    [mt, ht] = (0, _.useState)(!1),
    gt = i?.user?.role === `admin`,
    _t = i?.edition?.status === `published`,
    vt = !!i?.edition && i.edition.id !== i.workingId;
  function yt(e) {
    vt ||
      (s((t) => {
        if (!t) return t;
        let n = structuredClone(t);
        e(n);
        let r = new Set(ph(t, n));
        (r.size || mh(t, n, [...r])) && ht(!0);
        for (let e of n.products)
          (r.has(e.id)
            ? ((e.reviewed = !1), pt.current.delete(e.id))
            : e.reviewed &&
              !t.products.find((t) => t.id === e.id)?.reviewed &&
              pt.current.add(e.id),
            e.reviewed || pt.current.delete(e.id));
        return n;
      }),
      S(!0));
  }
  async function bt(e = m, t = f, n = c) {
    let i = ++ft.current;
    try {
      let o = await kS(`data`, {
        scope: [`catalog`, `assistant`].includes(n) ? `offer` : `work`,
        includePrices: !1,
        editionId: e,
        context: t,
        packagings: ze,
        units: Pe,
        quantities: Object.fromEntries(
          Object.entries(D).filter(([, e]) => e > 0 && Number.isFinite(e)),
        ),
      });
      return i === ft.current
        ? ((o.priceRequestKey = JSON.stringify([t, D, ze, Pe])),
          a(o),
          r(!0),
          it.current &&
            ((it.current = !1),
            l(o.user.role === `admin` ? `overview` : `catalog`)),
          (!ct.current || lt.current !== o.edition?.id) &&
            (s(o.state || null),
            se(o.edition?.name || ``),
            S(!1),
            ht(!1),
            pt.current.clear()),
          (lt.current = o.edition?.id || ``),
          b(``),
          o)
        : null;
    } catch (e) {
      return (
        i === ft.current &&
          (e.status === 401 ? (r(!1), a(null), s(null)) : b(e.message)),
        null
      );
    }
  }
  ((0, _.useEffect)(() => {
    let e = new URLSearchParams(window.location.hash.slice(1)).get(
      `activation`,
    );
    (e &&
      (Xe((t) => ({ ...t, token: e })),
      window.history.replaceState({}, ``, window.location.pathname)),
      kS(`status`)
        .then((e) => {
          (t(e.initialized), de(e.canSetup), e.initialized && bt());
        })
        .catch((e) => b(e.message)));
  }, []),
    (0, _.useEffect)(() => {
      n && bt(m, f);
    }, [
      m,
      f.county,
      f.segment,
      f.delivery,
      f.locality,
      f.quantity,
      f.packaging,
      [`catalog`, `assistant`].includes(c),
      D,
      ze,
      Pe,
    ]),
    (0, _.useEffect)(() => {
      c === `team` &&
        gt &&
        kS(`users`)
          .then(pe)
          .catch((e) => F.error(e.message));
    }, [c, gt]));
  let xt = JSON.stringify([f, D, ze, Pe]),
    St =
      c === `catalog` ||
      c === `assistant` ||
      I === `compare` ||
      (typeof document < `u` && !!document.modelContext?.registerTool),
    Ct = (0, _.useMemo)(
      () =>
        St
          ? o
            ? o.products
                .filter((e) => e.active)
                .map((e) => {
                  let t = {
                      ...f,
                      quantity: D[e.id] ?? f.quantity ?? 1e3,
                      packaging: ze[e.id] ?? f.packaging,
                    },
                    n = wy(o, e, t, Pe[e.id] ?? e.unit);
                  return {
                    ...Ty(o, e, t, Pe[e.id] ?? e.unit, n),
                    detail: e,
                    internal: n,
                  };
                })
            : (i?.products || []).map((e) => {
                let t = D[e.id] ?? f.quantity ?? 1e3,
                  n =
                    t > 0 &&
                    Number.isFinite(t) &&
                    (e.unit === `kg` || Number.isInteger(t));
                return i?.priceRequestKey === xt && n
                  ? e
                  : {
                      ...e,
                      price: {
                        ok: !1,
                        error: n
                          ? `Recalculare în curs…`
                          : `Cantitate invalidă`,
                      },
                      variants: {},
                    };
              })
          : [],
      [St, o, i, f, D, ze, Pe, xt],
    ),
    wt = o?.localities || i?.localities || [];
  (0, _.useEffect)(() => {
    f.locality &&
      !wt.some((e) => e.id === f.locality && e.countyId === f.county) &&
      !x &&
      p((e) => ({ ...e, locality: `` }));
  }, [i?.edition?.id, o, f.locality, f.county]);
  function Tt(e, t) {
    (we({ family: e, productId: t }), jt(`formulas`));
  }
  let [Et, Dt] = (0, _.useState)(null),
    Ot = (0, _.useRef)({}),
    kt = (0, _.useRef)(``),
    At = (0, _.useRef)(null);
  (Object.entries(D).map(([e, t]) => ({
    id: e,
    product: Ct.find((t) => t.id === e),
    quantity: t,
  })),
    (0, _.useEffect)(() => {
      ot.current = ``;
    }, [D, ze, Pe, Oe, Le, f, m, k, ee, N, j, ne, He, ge]),
    (0, _.useEffect)(() => {
      let e = (e) => {
        ct.current && (e.preventDefault(), (e.returnValue = ``));
      };
      return (
        window.addEventListener(`beforeunload`, e),
        () => window.removeEventListener(`beforeunload`, e)
      );
    }, []));
  function jt(e) {
    if (
      x &&
      ([`catalog`, `assistant`, `offers`, `versions`].includes(e) ||
        [`catalog`, `assistant`, `offers`, `versions`].includes(c))
    ) {
      F.error(
        `Salvează modificările înainte de a schimba versiunea consultată.`,
      );
      return;
    }
    (x || (h(``), Re(!1)), l(e));
  }
  let Mt = () =>
    x
      ? (F.error(
          `Salvează modificările ediției înainte de această operațiune.`,
        ),
        !0)
      : !1;
  async function Nt(e) {
    v(!0);
    try {
      await e();
    } catch (e) {
      F.error(e.message);
    } finally {
      v(!1);
    }
  }
  async function Pt(n) {
    (n.preventDefault(), b(``), v(!0));
    try {
      (await kS(e ? `login` : `setup`, Ye),
        Xe((e) => ({ ...e, password: ``, token: `` })),
        t(!0),
        await bt());
    } catch (e) {
      b(e.message);
    } finally {
      v(!1);
    }
  }
  async function Ft() {
    o &&
      (await Nt(async () => {
        let e = await kS(`edition/save`, {
          id: i.edition.id,
          revision: i.edition.revision,
          name: oe,
          state: o,
          verifiedIds: [...pt.current],
        });
        ((ct.current = !1), S(!1), ht(!1), pt.current.clear());
        let t = e.id || i.edition.id;
        (h(t),
          await bt(t),
          F.success(
            e.costRevision
              ? `Salvat: ` + e.name
              : `Modificările au fost salvate.`,
          ));
      }));
  }
  async function It(e) {
    await Nt(async () => ae(await kS(`quote/` + e)));
  }
  function Lt(e, t) {
    let n = t || D,
      r = e?.length ? e : [f.segment],
      a = {
        ...f,
        locality: ``,
        ...He,
        offerKind: ge,
        editionId: i.edition.id,
        historicalEdition: Le && i.edition.id !== i.activeId,
        title: k,
        customer: ge === `general` ? `` : ee,
        validUntil: N,
        notes: j,
        parentId: ge === `general` ? null : ne,
        items: Object.entries(n).map(([e, t]) => ({
          id: e,
          quantity: t,
          source: Oe[e],
          unit: Pe[e],
          packaging: ze[e] ?? f.packaging,
        })),
      },
      o = JSON.stringify([a, r]);
    return (
      kt.current !== o && ((kt.current = o), (Ot.current = {})),
      r.map((e) => ({
        ...a,
        segment: e,
        requestKey: Ot.current[e] ?? (Ot.current[e] = gb()),
      }))
    );
  }
  async function Rt(e, t) {
    Mt() ||
      (await Nt(async () => {
        let n = Lt(e, t);
        n.length > 1
          ? ((At.current = { segments: e, selection: t }),
            Dt(await kS(`quote/batch-preview`, { requests: n })))
          : ae(await kS(`quote/preview`, n[0]));
      }));
  }
  async function zt(e, t) {
    if (!Mt()) {
      if (!Object.keys(t || D).length) {
        F.error(`Selectează cel puțin un produs.`);
        return;
      }
      await Nt(async () => {
        let n = Lt(e, t);
        (n.length > 1
          ? Dt(await kS(`quote/batch`, { requests: n }))
          : ae(await kS(`quote/` + (await kS(`quote`, n[0])).id)),
          await bt(),
          F.success(
            n.length > 1
              ? `${n.length} liste au fost salvate, cu prețuri separate pe categorie.`
              : `Lista a fost salvată. Prețurile ei rămân neschimbate.`,
          ));
      });
    }
  }
  function Bt(e) {
    (O((t) => ({ ...t, [e]: t[e] || f.quantity || 1e3 })), (ot.current = ``));
  }
  function Vt() {
    Mt() ||
      (ye((e) => e + 1),
      Dt(null),
      (Ot.current = {}),
      (kt.current = ``),
      Ce(1),
      _e(`general`),
      xe(!1),
      h(``),
      Re(!1),
      O({}),
      Be({}),
      Fe({}),
      ke({}),
      te(``),
      A(`Listă de prețuri`),
      M(``),
      Ue({
        ...Tb(),
        deliveryCity: wt.find((e) => e.id === f.locality)?.name || ``,
      }),
      P(new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)),
      re(null),
      l(`catalog`),
      (ot.current = ``));
  }
  function Ht(e) {
    Mt() ||
      (ye((e) => e + 1),
      Ce(2),
      _e(`custom`),
      ae(null),
      Re(!1),
      ke(
        Object.fromEntries(
          e.lines.map((t) => [
            t.id,
            {
              name: e.number + ` · ` + e.editionName,
              price: t.unitPrice,
              currency: `RON`,
              unit: t.unit,
              vatMode: e.retail ? `gross` : `net`,
              vatRate: e.vat,
              unitsPerOfferUnit: 1,
              offerUnit: t.unit,
            },
          ]),
        ),
      ),
      Fe(Object.fromEntries(e.lines.map((e) => [e.id, e.unit]))),
      Be(
        Object.fromEntries(
          e.lines.filter((e) => e.packaging).map((e) => [e.id, e.packaging]),
        ),
      ),
      O(Object.fromEntries(e.lines.map((e) => [e.id, e.quantity]))),
      te(e.customer),
      A(e.title + ` · revizie`),
      M(e.notes),
      Ue(Object.fromEntries(Object.keys(Tb()).map((t) => [t, e[t] || ``]))),
      re(e.id),
      p({
        county: e.county,
        segment: e.segment,
        delivery: e.delivery,
        locality: e.locality || ``,
        quantity: 1e3,
      }),
      h(i.activeId || ``),
      l(`catalog`),
      (ot.current = ``),
      F.info(
        `Revizia folosește ediția activă. Oferta inițială este păstrată.`,
      ));
  }
  return (
    (0, _.useEffect)(() => {
      let e = document.modelContext;
      if (!e?.registerTool || !n) return;
      let t = new AbortController();
      for (let n of [
        {
          name: `search_offer_catalog`,
          description: `Search the price catalogue for the currently selected county and commercial segment.`,
          inputSchema: {
            type: `object`,
            properties: { query: { type: `string` } },
            required: [`query`],
            additionalProperties: !1,
          },
          annotations: { readOnlyHint: !0 },
          execute: async (e) => {
            if (typeof e?.query != `string`) throw Error(`query is required`);
            return Ct.filter(
              (t) =>
                (be || Fy(t)) &&
                t.name.toLowerCase().includes(e.query.toLowerCase()),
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
          name: `stage_offer_products`,
          description: `Add selected product IDs and quantities to the visible draft offer. Does not save or issue the offer.`,
          inputSchema: {
            type: `object`,
            properties: {
              items: {
                type: `array`,
                items: {
                  type: `object`,
                  properties: {
                    id: { type: `string` },
                    quantity: { type: `number`, exclusiveMinimum: 0 },
                  },
                  required: [`id`, `quantity`],
                  additionalProperties: !1,
                },
              },
            },
            required: [`items`],
            additionalProperties: !1,
          },
          annotations: { readOnlyHint: !1 },
          execute: async (e) => {
            if (
              !Array.isArray(e?.items) ||
              e.items.length > 500 ||
              e.items.some(
                (e) =>
                  typeof e.id != `string` ||
                  !Number.isFinite(e.quantity) ||
                  e.quantity <= 0 ||
                  !Ct.some(
                    (t) => t.id === e.id && t.price.ok && (t.reviewed || gt),
                  ),
              )
            )
              throw Error(`Produse sau cantități invalide.`);
            return (
              O((t) => ({
                ...t,
                ...Object.fromEntries(e.items.map((e) => [e.id, e.quantity])),
              })),
              l(`catalog`),
              Ce(2),
              (ot.current = ``),
              { staged: e.items.length, saved: !1 }
            );
          },
        },
      ])
        try {
          Promise.resolve(e.registerTool(n, { signal: t.signal })).catch(
            () => {},
          );
        } catch {}
      return () => t.abort();
    }, [n, Ct, be]),
    n
      ? (0, z.jsxs)(pS, {
          style: { "--sidebar-width": `14rem` },
          children: [
            (0, z.jsxs)(mS, {
              children: [
                (0, z.jsxs)(_S, {
                  children: [
                    (0, z.jsxs)(`div`, {
                      className: `brand`,
                      children: [
                        (0, z.jsx)(`img`, {
                          className: `brand-logo`,
                          src: `/logo-electric.svg`,
                          alt: `ELECTRIC`,
                        }),
                        (0, z.jsx)(`span`, { children: `POLITICĂ COMERCIALĂ` }),
                      ],
                    }),
                    (0, z.jsx)(Gx, {}),
                  ],
                }),
                (0, z.jsxs)(yS, {
                  children: [
                    (0, z.jsx)(`p`, {
                      className: `nav-label`,
                      children: gt
                        ? `CONFIGURARE COMPANIE`
                        : `SPAȚIU COMERCIAL`,
                    }),
                    (0, z.jsx)(bS, {
                      children: jS
                        .filter((e) => e.id !== `flexible` && (!e.admin || gt))
                        .map((e, t) =>
                          (0, z.jsxs)(
                            xS,
                            {
                              children: [
                                gt &&
                                  e.id === `assistant` &&
                                  (0, z.jsx)(`p`, {
                                    className: `nav-label`,
                                    children: `OFERTARE`,
                                  }),
                                (0, z.jsxs)(CS, {
                                  isActive: c === e.id,
                                  onClick: () => jt(e.id),
                                  children: [
                                    (0, z.jsx)(e.icon, {}),
                                    (0, z.jsx)(`span`, { children: e.label }),
                                    e.id === `offers` &&
                                      (0, z.jsx)(`small`, {
                                        className: `nav-count`,
                                        children: i.quotes.length,
                                      }),
                                  ],
                                }),
                              ],
                            },
                            e.id,
                          ),
                        ),
                    }),
                    (0, z.jsxs)(`div`, {
                      className: `sidebar-note`,
                      children: [
                        (0, z.jsx)(dt, { size: 18 }),
                        (0, z.jsx)(`p`, {
                          children: gt
                            ? `Costurile și formulele sunt vizibile doar administratorilor.`
                            : `Ai acces la prețurile comerciale și la ofertele tale.`,
                        }),
                      ],
                    }),
                  ],
                }),
                (0, z.jsx)(vS, {
                  children: (0, z.jsxs)(`div`, {
                    className: `user-row`,
                    children: [
                      (0, z.jsx)(`span`, {
                        className: `avatar`,
                        children: i.user.name.slice(0, 2).toUpperCase(),
                      }),
                      (0, z.jsxs)(`div`, {
                        children: [
                          (0, z.jsx)(`b`, { children: i.user.name }),
                          (0, z.jsx)(`small`, {
                            children: gt ? `Administrator` : `Agent de vânzări`,
                          }),
                        ],
                      }),
                      (0, z.jsx)(H, {
                        variant: `ghost`,
                        size: `icon`,
                        "aria-label": `Deconectare`,
                        onClick: () =>
                          Nt(async () => {
                            (await kS(`logout`, {}),
                              (it.current = !0),
                              (ct.current = !1),
                              S(!1),
                              h(``),
                              r(!1),
                              s(null),
                              a(null),
                              O({}),
                              Be({}),
                              Fe({}),
                              ke({}),
                              Re(!1));
                          }),
                        children: (0, z.jsx)(Je, { size: 17 }),
                      }),
                    ],
                  }),
                }),
              ],
            }),
            (0, z.jsxs)(gS, {
              children: [
                (0, z.jsxs)(`header`, {
                  className: `topbar`,
                  children: [
                    (0, z.jsx)(hS, {}),
                    (0, z.jsx)(Gx, { compact: !0 }),
                    (0, z.jsxs)(`span`, {
                      children: [
                        `ELECTRIC `,
                        (0, z.jsx)(je, { size: 14 }),
                        ` `,
                        jS.find((e) => e.id === c)?.label,
                      ],
                    }),
                    (0, z.jsxs)(`div`, {
                      className: `top-right`,
                      children: [
                        gt &&
                          ![`catalog`, `assistant`, `offers`].includes(c) &&
                          (0, z.jsxs)(`button`, {
                            className: `mode-toggle ` + (u ? `active` : ``),
                            onClick: () => d((e) => !e),
                            children: [
                              (0, z.jsx)(ut, { size: 15 }),
                              u ? `Mod avansat` : `Mod simplu`,
                            ],
                          }),
                        (0, z.jsx)(`span`, {
                          className: `status-pill ` + (_t ? `green` : `amber`),
                          children: _t ? `Ediție publicată` : `Ediție în lucru`,
                        }),
                        (0, z.jsx)(`span`, {
                          className: `date-today`,
                          children: new Date().toLocaleDateString(`ro-RO`, {
                            day: `numeric`,
                            month: `long`,
                            year: `numeric`,
                          }),
                        }),
                      ],
                    }),
                  ],
                }),
                (0, z.jsxs)(`main`, {
                  className: `workspace`,
                  "data-page": c,
                  "data-flow-step": Se,
                  children: [
                    (0, z.jsxs)(`div`, {
                      className: `page-heading`,
                      children: [
                        (0, z.jsxs)(`div`, {
                          children: [
                            (0, z.jsx)(`p`, {
                              className: `eyebrow`,
                              children: [
                                `catalog`,
                                `assistant`,
                                `offers`,
                              ].includes(c)
                                ? `COMERCIAL`
                                : `BACK-OFFICE`,
                            }),
                            (0, z.jsx)(`h1`, {
                              children: jS.find((e) => e.id === c)?.label,
                            }),
                            (0, z.jsx)(`p`, {
                              children: {
                                assistant: `Descrie cererea sau importă lista clientului. Verifică produsele și calculează oferta.`,
                                flexible: `Categorii editabile și unități clare pentru secția de ambalaje flexibile.`,
                                overview: `Costurile comune, utilajele și produsele, într-un singur loc.`,
                                packaging: `Costuri și capacități pentru sac, tăviță standard și tăviță mini.`,
                                expenses: `Introduci cheltuielile o singură dată. Produsele le preiau automat.`,
                                machines: `Mașini, consumuri și productivități. Alegerea utilajului îți aparține.`,
                                catalog: `Selectează exact produsele de care are nevoie clientul.`,
                                offers: `Ofertele emise păstrează prețurile și condițiile de la data salvării.`,
                                costs: `Toate familiile de produse. Costuri defalcate și preț de fabrică actualizat pe loc.`,
                                preforms: `Tarife pe standard, gramaje și transportul până la fabrică.`,
                                policies: `Controlează adaosul pe categorie comercială, județ și familie.`,
                                transfer: `Mută datele între versiuni și calculatoare, cu verificare și copie de siguranță.`,
                                versions: `Reviziile noi păstrează intacte edițiile și ofertele anterioare.`,
                                team: `Conturi individuale și acces separat la costuri și vânzare.`,
                                email: `Oferte cu PDF atașat și un expeditor al companiei.`,
                                analysis: `Vezi cât reprezintă fiecare cost în prețul final, pentru fiecare selecție.`,
                                formulas: `Descrii costurile. Verifici formula propusă. O aplici în ediția în lucru.`,
                              }[c],
                            }),
                          ],
                        }),
                        [`catalog`, `assistant`, `offers`].includes(c)
                          ? (0, z.jsxs)(H, {
                              onClick: Vt,
                              children: [(0, z.jsx)(rt, {}), `Ofertă nouă`],
                            })
                          : gt && ![`team`, `email`].includes(c)
                            ? (0, z.jsx)(`div`, {
                                className: `heading-actions`,
                                children: vt
                                  ? (0, z.jsxs)(H, {
                                      onClick: () => {
                                        (le(
                                          i.nextRevisionName || oh(i.editions),
                                        ),
                                          L(`clone`));
                                      },
                                      children: [
                                        (0, z.jsx)(Ie, {}),
                                        `Revizie nouă`,
                                      ],
                                    })
                                  : (0, z.jsxs)(z.Fragment, {
                                      children: [
                                        (0, z.jsx)(H, {
                                          variant: `ghost`,
                                          disabled: !x || g,
                                          onClick: () => {
                                            ((ct.current = !1), S(!1), bt());
                                          },
                                          children: `Renunță`,
                                        }),
                                        (0, z.jsxs)(H, {
                                          disabled: !x || g,
                                          onClick: Ft,
                                          children: [
                                            g
                                              ? (0, z.jsx)(Ke, {
                                                  className: `spin`,
                                                })
                                              : (0, z.jsx)(st, {}),
                                            `Salvează modificările`,
                                          ],
                                        }),
                                      ],
                                    }),
                              })
                            : null,
                      ],
                    }),
                    y &&
                      (0, z.jsxs)(`div`, {
                        className: `error-banner`,
                        role: `alert`,
                        children: [
                          y,
                          (0, z.jsx)(H, {
                            variant: `outline`,
                            onClick: () => bt(),
                            children: `Reîncearcă`,
                          }),
                        ],
                      }),
                    i.edition &&
                      [`versions`, `costs`, `catalog`, `assistant`].includes(
                        c,
                      ) &&
                      (c !== `catalog` || Se > 0) &&
                      (0, z.jsxs)(`div`, {
                        className: `edition-strip`,
                        children: [
                          (0, z.jsx)(`div`, {
                            className: `edition-icon`,
                            children: (0, z.jsx)(Ge, { size: 19 }),
                          }),
                          (0, z.jsxs)(`div`, {
                            children: [
                              (0, z.jsx)(`small`, {
                                children: `EDIȚIA DE PREȚURI`,
                              }),
                              (0, z.jsx)(`strong`, {
                                children: i.edition.name,
                              }),
                            ],
                          }),
                          (0, z.jsx)(Z, {
                            label: `Ediția consultată`,
                            value: i.edition.id,
                            onChange: (e) => {
                              Mt() || (Re(!1), h(e));
                            },
                            options: i.editions
                              .filter((e) => gt || e.status === `published`)
                              .map((e) => ({
                                value: e.id,
                                label:
                                  e.name +
                                  (e.id === i.activeId
                                    ? ` · activă`
                                    : e.status === `draft`
                                      ? ` · în lucru`
                                      : ` · arhivă`),
                              })),
                          }),
                          (0, z.jsx)(`span`, {
                            className: `chip ` + (x ? `amber` : ``),
                            children: x
                              ? `Modificări nesalvate`
                              : _t
                                ? `Prețuri păstrate`
                                : `Ciornă`,
                          }),
                          !_t &&
                            gt &&
                            (0, z.jsxs)(H, {
                              variant: `outline`,
                              size: `sm`,
                              onClick: () => {
                                Mt() || L(`publish`);
                              },
                              children: [
                                `Activează ediția`,
                                (0, z.jsx)(De, { size: 14 }),
                              ],
                            }),
                        ],
                      }),
                    gt &&
                      o &&
                      vt &&
                      ![
                        `catalog`,
                        `assistant`,
                        `offers`,
                        `versions`,
                        `team`,
                        `email`,
                      ].includes(c) &&
                      (0, z.jsxs)(`div`, {
                        className: `info-note`,
                        children: [
                          `Consulți o versiune păstrată în istoric. `,
                          (0, z.jsx)(H, {
                            variant: `outline`,
                            size: `sm`,
                            onClick: () => {
                              (h(``), bt(``));
                            },
                            children: `Înapoi la configurarea curentă`,
                          }),
                        ],
                      }),
                    i.edition &&
                      _t &&
                      i.edition.id !== i.activeId &&
                      [`catalog`, `assistant`].includes(c) &&
                      (0, z.jsxs)(`div`, {
                        className: `historical-warning`,
                        children: [
                          (0, z.jsxs)(`b`, {
                            children: [
                              `Ai selectat o ediție anterioară: `,
                              i.edition.name,
                            ],
                          }),
                          (0, z.jsxs)(`label`, {
                            className: `check-label`,
                            children: [
                              (0, z.jsx)(jh, {
                                checked: Le,
                                onCheckedChange: (e) => Re(e === !0),
                              }),
                              `Confirm folosirea acestei ediții pentru oferta curentă`,
                            ],
                          }),
                          (0, z.jsx)(H, {
                            variant: `outline`,
                            size: `sm`,
                            onClick: () => {
                              (h(``), Re(!1));
                            },
                            children: `Revino la ultima ediție activă`,
                          }),
                        ],
                      }),
                    c === `assistant` &&
                      i.edition &&
                      (0, z.jsx)(
                        yb,
                        {
                          data: i,
                          historicalEdition: Le && i.edition.id !== i.activeId,
                          onStage: (e, t) => {
                            (Ce(2),
                              _e(`mixed`),
                              ke(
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
                                      unitsPerOfferUnit:
                                        e.sourceUnitsPerOfferUnit,
                                      offerUnit: e.unit,
                                    },
                                  ]),
                                ),
                              ),
                              p({ ...e, quantity: 1e3 }),
                              O(
                                Object.fromEntries(
                                  t.map((e) => [e.id, e.quantity]),
                                ),
                              ),
                              Fe(
                                Object.fromEntries(
                                  t.map((e) => [e.id, e.unit]),
                                ),
                              ),
                              Be(
                                Object.fromEntries(
                                  t
                                    .filter((e) => e.packaging)
                                    .map((e) => [e.id, e.packaging]),
                                ),
                              ),
                              h(i.edition.id),
                              re(null),
                              te(``),
                              A(`Listă de prețuri`),
                              M(``),
                              Ue({
                                ...Tb(),
                                deliveryCity:
                                  wt.find((t) => t.id === e.locality)?.name ||
                                  ``,
                              }),
                              l(`catalog`),
                              (ot.current = ``),
                              F.success(
                                `Selecția verificată este în ofertă. Verifică lista și condițiile comerciale.`,
                              ));
                          },
                        },
                        i.edition.id,
                      ),
                    c === `assistant` &&
                      !i.edition &&
                      (0, z.jsxs)(`section`, {
                        className: `panel panel-pad`,
                        children: [
                          (0, z.jsx)(`h2`, { children: `Nicio ediție activă` }),
                          (0, z.jsx)(`p`, {
                            children: `Administratorul trebuie să activeze politica verificată înainte de ofertare.`,
                          }),
                        ],
                      }),
                    c === `flexible` &&
                      o &&
                      (0, z.jsx)(Cb, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        go: jt,
                      }),
                    c === `overview` &&
                      o &&
                      (0, z.jsx)(Ax, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        go: jt,
                      }),
                    c === `expenses` &&
                      o &&
                      (0, z.jsx)(kx, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        advanced: u,
                        go: jt,
                      }),
                    c === `packaging` &&
                      o &&
                      (0, z.jsx)(wb, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        advanced: u,
                      }),
                    c === `machines` &&
                      o &&
                      (0, z.jsx)(Ex, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        advanced: u,
                        go: jt,
                      }),
                    c === `catalog` &&
                      (i.edition
                        ? (0, z.jsx)(
                            ab,
                            {
                              kind: ge,
                              setKind: _e,
                              products: Ct,
                              data: i,
                              isAdmin: gt,
                              locked: _t,
                              busy: g,
                              dirty: x,
                              historicalConfirmed: Le,
                              step: Se,
                              setStep: Ce,
                              special: be,
                              setSpecial: xe,
                              ctx: f,
                              setCtx: p,
                              localities: wt,
                              basket: D,
                              setBasket: O,
                              packs: ze,
                              setPacks: Be,
                              setUnits: Fe,
                              customer: ee,
                              setCustomer: te,
                              title: k,
                              setTitle: A,
                              validUntil: N,
                              setValidUntil: P,
                              notes: j,
                              setNotes: M,
                              commercial: He,
                              updateCommercial: We,
                              preview: Rt,
                              save: zt,
                              go: jt,
                              sources: Oe,
                              onReoffer: (e) =>
                                Nt(async () => Ht(await kS(`quote/` + e))),
                            },
                            ve,
                          )
                        : (0, z.jsxs)(Ux, {
                            className: `empty-state`,
                            children: [
                              (0, z.jsx)(Te, {}),
                              (0, z.jsx)(`h2`, {
                                children: `Nicio ediție activă`,
                              }),
                              (0, z.jsx)(`p`, {
                                children: `Administratorul trebuie să verifice și să activeze ediția de prețuri.`,
                              }),
                            ],
                          })),
                    c === `transfer` &&
                      gt &&
                      (0, z.jsx)(cb, {
                        dirty: x,
                        onImported: async () => {
                          ((ct.current = !1),
                            S(!1),
                            h(``),
                            O({}),
                            Be({}),
                            Fe({}),
                            ke({}),
                            ae(null),
                            Re(!1),
                            await bt(``, f, `transfer`));
                        },
                      }),
                    c === `email` && gt && (0, z.jsx)(Nx, {}),
                    c === `analysis` &&
                      o &&
                      (0, z.jsx)(Ix, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        context: f,
                        setContext: p,
                        onFormula: Tt,
                        onOffer: (e) => {
                          Mt() ||
                            (Ce(2),
                            Be((t) => ({
                              ...t,
                              [e]:
                                f.packaging ??
                                Zv(o.products.find((t) => t.id === e)),
                            })),
                            Bt(e),
                            Ue((e) => ({
                              ...e,
                              deliveryCity:
                                wt.find((e) => e.id === f.locality)?.name ||
                                e.deliveryCity,
                            })),
                            h(i.edition.id),
                            l(`catalog`));
                        },
                      }),
                    c === `formulas` &&
                      o &&
                      (0, z.jsx)(Hx, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        initial: R,
                      }),
                    c === `costs` &&
                      o &&
                      (0, z.jsx)(Xb, {
                        onFormula: Tt,
                        state: o,
                        edit: yt,
                        locked: vt,
                        context: f,
                        advanced: u,
                        go: jt,
                      }),
                    c === `preforms` &&
                      o &&
                      (0, z.jsx)(fx, {
                        context: f,
                        state: o,
                        edit: yt,
                        locked: vt,
                        advanced: u,
                        go: jt,
                      }),
                    c === `policies` &&
                      o &&
                      (0, z.jsx)(hx, {
                        state: o,
                        edit: yt,
                        locked: vt,
                        advanced: u,
                      }),
                    c === `offers` &&
                      (0, z.jsxs)(`section`, {
                        className: `panel`,
                        children: [
                          (0, z.jsxs)(`div`, {
                            className: `panel-title`,
                            children: [
                              (0, z.jsx)(`h2`, {
                                children: `Istoricul ofertelor`,
                              }),
                              (0, z.jsx)(Hy, {
                                "aria-label": `Caută client în istoric`,
                                placeholder: `Caută client, ofertă sau număr…`,
                                value: Ae,
                                onChange: (e) => Me(e.target.value),
                              }),
                              (0, z.jsxs)(`span`, {
                                className: `chip`,
                                children: [i.quotes.length, ` oferte`],
                              }),
                            ],
                          }),
                          i.quotes.length
                            ? (0, z.jsxs)(Mh, {
                                children: [
                                  (0, z.jsx)(Nh, {
                                    children: (0, z.jsxs)(W, {
                                      children: [
                                        (0, z.jsx)(G, {
                                          children: `Număr / ofertă`,
                                        }),
                                        (0, z.jsx)(G, {
                                          children: `Destinatar`,
                                        }),
                                        (0, z.jsx)(G, {
                                          children: `Categorie`,
                                        }),
                                        (0, z.jsx)(G, {
                                          children: `Data emiterii`,
                                        }),
                                        (0, z.jsx)(G, {}),
                                      ],
                                    }),
                                  }),
                                  (0, z.jsx)(Ph, {
                                    children: i.quotes
                                      .filter((e) =>
                                        `${e.customer} ${e.title} ${e.number}`
                                          .toLocaleLowerCase(`ro`)
                                          .includes(Ae.toLocaleLowerCase(`ro`)),
                                      )
                                      .map((e) =>
                                        (0, z.jsxs)(
                                          W,
                                          {
                                            children: [
                                              (0, z.jsxs)(K, {
                                                children: [
                                                  (0, z.jsx)(`b`, {
                                                    children: e.title,
                                                  }),
                                                  (0, z.jsxs)(`small`, {
                                                    className: `cell-small`,
                                                    children: [
                                                      e.number,
                                                      e.parent_id
                                                        ? ` · revizie`
                                                        : ``,
                                                    ],
                                                  }),
                                                ],
                                              }),
                                              (0, z.jsx)(K, {
                                                children:
                                                  e.customer ||
                                                  `Listă de prețuri`,
                                              }),
                                              (0, z.jsx)(K, {
                                                children: hh[e.segment],
                                              }),
                                              (0, z.jsx)(K, {
                                                children: AS(e.created_at),
                                              }),
                                              (0, z.jsx)(K, {
                                                className: `num`,
                                                children: (0, z.jsxs)(`div`, {
                                                  className: `row-actions`,
                                                  children: [
                                                    (0, z.jsxs)(H, {
                                                      variant: `outline`,
                                                      size: `sm`,
                                                      onClick: () => It(e.id),
                                                      children: [
                                                        `Deschide`,
                                                        (0, z.jsx)(De, {
                                                          size: 15,
                                                        }),
                                                      ],
                                                    }),
                                                    (0, z.jsx)(H, {
                                                      variant: `outline`,
                                                      size: `sm`,
                                                      onClick: () =>
                                                        Nt(async () =>
                                                          Ht(
                                                            await kS(
                                                              `quote/` + e.id,
                                                            ),
                                                          ),
                                                        ),
                                                      children: `Reofertează`,
                                                    }),
                                                  ],
                                                }),
                                              }),
                                            ],
                                          },
                                          e.id,
                                        ),
                                      ),
                                  }),
                                ],
                              })
                            : (0, z.jsxs)(Ux, {
                                className: `empty-state`,
                                children: [
                                  (0, z.jsx)(Ve, {}),
                                  (0, z.jsx)(`h2`, {
                                    children: `Prima ofertă începe în catalog`,
                                  }),
                                  (0, z.jsx)(`p`, {
                                    children: `Selectează produsele și salvează oferta. O vei regăsi aici cu prețurile de la emitere.`,
                                  }),
                                  (0, z.jsxs)(H, {
                                    onClick: () => l(`catalog`),
                                    children: [
                                      `Deschide catalogul`,
                                      (0, z.jsx)(Ee, { size: 16 }),
                                    ],
                                  }),
                                ],
                              }),
                        ],
                      }),
                    c === `versions` &&
                      o &&
                      (0, z.jsxs)(z.Fragment, {
                        children: [
                          i.activeId &&
                            (0, z.jsxs)(`div`, {
                              className: `active-edition-note`,
                              role: `status`,
                              children: [
                                (0, z.jsx)(Ne, { size: 18 }),
                                (0, z.jsxs)(`div`, {
                                  children: [
                                    (0, z.jsxs)(`b`, {
                                      children: [
                                        `Ediție activă pentru agenți: `,
                                        i.editions.find(
                                          (e) => e.id === i.activeId,
                                        )?.name || `Politica publicată`,
                                      ],
                                    }),
                                    (0, z.jsx)(`p`, {
                                      children: `Colegii reîncarcă aceeași adresă și intră în Prețuri & ofertare. Ciorna pentru modificări este separată de ediția activă.`,
                                    }),
                                  ],
                                }),
                              ],
                            }),
                          !vt &&
                            (0, z.jsx)(`div`, {
                              className: `panel panel-pad mb-5`,
                              children: (0, z.jsx)(Q, {
                                label: `Numele ediției în lucru`,
                                children: (0, z.jsx)(Hy, {
                                  value: oe,
                                  onChange: (e) => {
                                    (se(e.target.value), S(!0));
                                  },
                                }),
                              }),
                            }),
                          (0, z.jsxs)(`div`, {
                            className: `versions-intro`,
                            children: [
                              (0, z.jsxs)(`div`, {
                                children: [
                                  (0, z.jsx)(`h2`, {
                                    children: `Un preț nou. Un istoric păstrat.`,
                                  }),
                                  (0, z.jsx)(`p`, {
                                    children: `Salvarea modificărilor de cost creează o revizie nouă. Verificarea și completarea catalogului păstrează numele reviziei. După ziua 20, denumirea propusă folosește luna următoare.`,
                                  }),
                                ],
                              }),
                              (0, z.jsxs)(H, {
                                onClick: () => {
                                  Mt() ||
                                    (le(i.nextRevisionName || oh(i.editions)),
                                    L(`clone`));
                                },
                                children: [
                                  (0, z.jsx)(rt, {}),
                                  `Creează revizie`,
                                ],
                              }),
                            ],
                          }),
                          (0, z.jsx)(`section`, {
                            className: `panel`,
                            children: (0, z.jsxs)(Mh, {
                              children: [
                                (0, z.jsx)(Nh, {
                                  children: (0, z.jsxs)(W, {
                                    children: [
                                      (0, z.jsx)(G, { children: `Ediție` }),
                                      (0, z.jsx)(G, { children: `Stare` }),
                                      (0, z.jsx)(G, {
                                        children: `Actualizată`,
                                      }),
                                      (0, z.jsx)(G, { children: `Acțiuni` }),
                                    ],
                                  }),
                                }),
                                (0, z.jsx)(Ph, {
                                  children: i.editions.map((e) =>
                                    (0, z.jsxs)(
                                      W,
                                      {
                                        children: [
                                          (0, z.jsxs)(K, {
                                            children: [
                                              (0, z.jsx)(`b`, {
                                                children: e.name,
                                              }),
                                              (0, z.jsx)(`small`, {
                                                className: `cell-small`,
                                                children: e.parent_id
                                                  ? `Revizie derivată dintr-o ediție anterioară`
                                                  : `Ediție inițială`,
                                              }),
                                            ],
                                          }),
                                          (0, z.jsx)(K, {
                                            children: (0, z.jsx)(`span`, {
                                              className:
                                                `status-pill ` +
                                                (e.id === i.activeId
                                                  ? `green`
                                                  : e.status === `draft`
                                                    ? `amber`
                                                    : ``),
                                              children:
                                                e.id === i.activeId
                                                  ? `Activă`
                                                  : e.id === i.workingId &&
                                                      e.status === `draft`
                                                    ? `În lucru`
                                                    : e.status === `draft`
                                                      ? `Ciornă anterioară`
                                                      : `Arhivă`,
                                            }),
                                          }),
                                          (0, z.jsx)(K, {
                                            children: AS(e.updated_at),
                                          }),
                                          (0, z.jsx)(K, {
                                            children: (0, z.jsxs)(`div`, {
                                              className: `row-actions`,
                                              children: [
                                                (0, z.jsx)(H, {
                                                  size: `sm`,
                                                  variant: `outline`,
                                                  onClick: () => {
                                                    Mt() ||
                                                      (h(e.id), l(`costs`));
                                                  },
                                                  children: `Consultă`,
                                                }),
                                                e.id !== i.edition.id &&
                                                  (0, z.jsx)(H, {
                                                    size: `sm`,
                                                    variant: `ghost`,
                                                    onClick: () =>
                                                      Nt(async () => {
                                                        (he(
                                                          await kS(
                                                            `data?edition=${e.id}&county=${f.county}&segment=${f.segment}&delivery=${f.delivery}`,
                                                          ),
                                                        ),
                                                          L(`compare`));
                                                      }),
                                                    children: `Compară`,
                                                  }),
                                              ],
                                            }),
                                          }),
                                        ],
                                      },
                                      e.id,
                                    ),
                                  ),
                                }),
                              ],
                            }),
                          }),
                          (0, z.jsxs)(`section`, {
                            className: `panel source-note`,
                            children: [
                              (0, z.jsx)(`h3`, {
                                children: `Cum se păstrează prețurile`,
                              }),
                              (0, z.jsx)(`p`, {
                                children: `Fiecare ediție păstrează catalogul, cursul valutar, costurile și politica comercială. Editezi ciorna, iar după activare continui într-o revizie nouă.`,
                              }),
                              (0, z.jsx)(`p`, {
                                children: `Ofertele deja emise își păstrează produsele, cantitățile și prețurile de la emitere. Produsele cu date incomplete rămân indisponibile pentru ofertare.`,
                              }),
                            ],
                          }),
                        ],
                      }),
                    c === `team` &&
                      gt &&
                      (0, z.jsxs)(z.Fragment, {
                        children: [
                          (0, z.jsxs)(`div`, {
                            className: `section-actions`,
                            children: [
                              (0, z.jsx)(`p`, {
                                className: `muted`,
                                children: `Agenții văd prețurile comerciale și propriile oferte. Administratorii gestionează costurile, formulele și politicile.`,
                              }),
                              (0, z.jsxs)(H, {
                                onClick: () => {
                                  (Qe({
                                    username: ``,
                                    password: ``,
                                    name: ``,
                                    role: `agent`,
                                  }),
                                    L(`account`));
                                },
                                children: [
                                  (0, z.jsx)(rt, {}),
                                  `Adaugă utilizator`,
                                ],
                              }),
                            ],
                          }),
                          (0, z.jsxs)(`section`, {
                            className: `panel`,
                            children: [
                              (0, z.jsx)(`div`, {
                                className: `panel-title`,
                                children: (0, z.jsx)(`h2`, {
                                  children: `Echipa ELECTRIC`,
                                }),
                              }),
                              (0, z.jsxs)(Mh, {
                                children: [
                                  (0, z.jsx)(Nh, {
                                    children: (0, z.jsxs)(W, {
                                      children: [
                                        (0, z.jsx)(G, {
                                          children: `Nume / utilizator`,
                                        }),
                                        (0, z.jsx)(G, { children: `Rol` }),
                                        (0, z.jsx)(G, { children: `Stare` }),
                                        (0, z.jsx)(G, {}),
                                      ],
                                    }),
                                  }),
                                  (0, z.jsx)(Ph, {
                                    children: fe?.users.map((e) =>
                                      (0, z.jsxs)(
                                        W,
                                        {
                                          children: [
                                            (0, z.jsxs)(K, {
                                              children: [
                                                (0, z.jsx)(`b`, {
                                                  children: e.name,
                                                }),
                                                (0, z.jsx)(`small`, {
                                                  className: `cell-small`,
                                                  children: e.username,
                                                }),
                                              ],
                                            }),
                                            (0, z.jsx)(K, {
                                              children:
                                                e.role === `admin`
                                                  ? `Administrator`
                                                  : `Agent`,
                                            }),
                                            (0, z.jsx)(K, {
                                              children: (0, z.jsx)(`span`, {
                                                className:
                                                  `status-pill ` +
                                                  (e.active ? `green` : ``),
                                                children: e.active
                                                  ? `Activ`
                                                  : `Dezactivat`,
                                              }),
                                            }),
                                            (0, z.jsx)(K, {
                                              className: `num`,
                                              children: (0, z.jsxs)(`div`, {
                                                className: `row-actions`,
                                                children: [
                                                  (0, z.jsx)(H, {
                                                    variant: `outline`,
                                                    size: `sm`,
                                                    onClick: () => {
                                                      (et({
                                                        id: e.id,
                                                        name: e.name,
                                                        password: ``,
                                                      }),
                                                        L(`reset`));
                                                    },
                                                    children: `Parolă nouă`,
                                                  }),
                                                  e.id !== i.user.id &&
                                                    (0, z.jsx)(H, {
                                                      variant: `ghost`,
                                                      size: `sm`,
                                                      onClick: () =>
                                                        Nt(async () => {
                                                          (await kS(
                                                            `users/update`,
                                                            {
                                                              id: e.id,
                                                              active: !e.active,
                                                            },
                                                          ),
                                                            pe(
                                                              await kS(`users`),
                                                            ),
                                                            F.success(
                                                              `Accesul a fost actualizat.`,
                                                            ));
                                                        }),
                                                      children: e.active
                                                        ? `Dezactivează`
                                                        : `Activează`,
                                                    }),
                                                ],
                                              }),
                                            }),
                                          ],
                                        },
                                        e.id,
                                      ),
                                    ),
                                  }),
                                ],
                              }),
                            ],
                          }),
                          (0, z.jsxs)(`section`, {
                            className: `panel audit-panel`,
                            children: [
                              (0, z.jsx)(`div`, {
                                className: `panel-title`,
                                children: (0, z.jsx)(`h2`, {
                                  children: `Activitate recentă`,
                                }),
                              }),
                              fe?.audit.length
                                ? (0, z.jsx)(`div`, {
                                    className: `audit-list`,
                                    children: fe.audit.map((e, t) =>
                                      (0, z.jsxs)(
                                        `div`,
                                        {
                                          children: [
                                            (0, z.jsx)(`span`, {
                                              className: `audit-dot`,
                                            }),
                                            (0, z.jsxs)(`div`, {
                                              children: [
                                                (0, z.jsx)(`b`, {
                                                  children: e.action,
                                                }),
                                                (0, z.jsx)(`p`, {
                                                  children: e.detail,
                                                }),
                                              ],
                                            }),
                                            (0, z.jsxs)(`small`, {
                                              children: [
                                                e.name,
                                                (0, z.jsx)(`br`, {}),
                                                AS(e.created_at),
                                              ],
                                            }),
                                          ],
                                        },
                                        t,
                                      ),
                                    ),
                                  })
                                : (0, z.jsxs)(Ux, {
                                    className: `empty-state`,
                                    children: [
                                      (0, z.jsx)(at, {}),
                                      (0, z.jsx)(`p`, {
                                        children: `Operațiunile de administrare și ofertele emise vor apărea aici.`,
                                      }),
                                    ],
                                  }),
                            ],
                          }),
                        ],
                      }),
                    x &&
                      gt &&
                      (0, z.jsxs)(`div`, {
                        className: `save-dock`,
                        children: [
                          (0, z.jsxs)(`div`, {
                            children: [
                              (0, z.jsx)(`b`, {
                                children: `Ai modificări nesalvate`,
                              }),
                              (0, z.jsx)(`span`, {
                                children: mt
                                  ? `La salvare: ` +
                                    (oe === i.edition.name
                                      ? i.nextRevisionName || oh(i.editions)
                                      : oe)
                                  : `Catalogul și verificarea păstrează numele reviziei. Publicarea pentru agenți este separată.`,
                              }),
                            ],
                          }),
                          (0, z.jsxs)(H, {
                            disabled: g,
                            onClick: Ft,
                            children: [
                              g
                                ? (0, z.jsx)(Ke, { className: `spin` })
                                : (0, z.jsx)(st, { size: 17 }),
                              `Salvează modificările`,
                            ],
                          }),
                        ],
                      }),
                  ],
                }),
              ],
            }),
            (0, z.jsx)(Om, {
              result: Et,
              onClose: () => Dt(null),
              onOpen: (e) => {
                (Dt(null), ae(e));
              },
              busy: g,
              canSave:
                _t &&
                !x &&
                (i.edition?.id === i.activeId || Le) &&
                Object.keys(At.current?.selection || {}).every(
                  (e) => Ct.find((t) => t.id === e)?.reviewed,
                ),
              onSave: () => zt(At.current?.segments, At.current?.selection),
            }),
            (0, z.jsx)(Px, {
              offer: ie,
              onClose: () => ae(null),
              onRevise: Ht,
            }),
            (0, z.jsx)(bm, {
              open: !!I && I !== `publish`,
              onOpenChange: (e) => !e && L(null),
              children: (0, z.jsxs)(Cm, {
                className: I === `compare` ? `offer-dialog` : ``,
                children: [
                  (0, z.jsxs)(wm, {
                    children: [
                      (0, z.jsx)(Em, {
                        children: {
                          clone: `Creează o revizie`,
                          account: `Adaugă utilizator`,
                          reset: `Resetează parola`,
                          product: `Adaugă produs`,
                          compare: `Comparație de prețuri`,
                        }[I || ``],
                      }),
                      (0, z.jsx)(Dm, {
                        children: {
                          clone: `Se copiază catalogul, costurile și politicile ediției selectate.`,
                          account: `Contul permite autentificare cu utilizator și parolă.`,
                          reset: `Sesiunile existente ale utilizatorului vor fi închise.`,
                          product: `Produsul rămâne nevalidat până completezi costurile.`,
                          compare: `Aceleași produse, județ și categorie comercială, între două ediții.`,
                        }[I || ``],
                      }),
                    ],
                  }),
                  I === `clone` &&
                    (0, z.jsxs)(z.Fragment, {
                      children: [
                        (0, z.jsx)(Q, {
                          label: `Numele noii ediții`,
                          children: (0, z.jsx)(Hy, {
                            value: ce,
                            onChange: (e) => le(e.target.value),
                          }),
                        }),
                        (0, z.jsx)(H, {
                          disabled: g,
                          onClick: () =>
                            Nt(async () => {
                              let e = await kS(`edition/clone`, {
                                id: i.edition.id,
                                name: ce,
                              });
                              (L(null),
                                h(e.id),
                                l(`costs`),
                                F.success(`Revizia a fost creată.`));
                            }),
                          children: `Creează revizia`,
                        }),
                      ],
                    }),
                  I === `account` &&
                    (0, z.jsxs)(`form`, {
                      onSubmit: (e) => {
                        (e.preventDefault(),
                          Nt(async () => {
                            (await kS(`users/create`, Ze),
                              Qe((e) => ({ ...e, password: `` })),
                              pe(await kS(`users`)),
                              L(null),
                              F.success(`Contul a fost creat.`));
                          }));
                      },
                      children: [
                        (0, z.jsx)(Q, {
                          label: `Nume`,
                          children: (0, z.jsx)(Hy, {
                            required: !0,
                            value: Ze.name,
                            onChange: (e) =>
                              Qe((t) => ({ ...t, name: e.target.value })),
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Utilizator`,
                          children: (0, z.jsx)(Hy, {
                            required: !0,
                            autoComplete: `off`,
                            value: Ze.username,
                            onChange: (e) =>
                              Qe((t) => ({ ...t, username: e.target.value })),
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Parolă (minimum 12 caractere)`,
                          children: (0, z.jsx)(Hy, {
                            required: !0,
                            type: `password`,
                            minLength: 12,
                            autoComplete: `new-password`,
                            value: Ze.password,
                            onChange: (e) =>
                              Qe((t) => ({ ...t, password: e.target.value })),
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Rol`,
                          children: (0, z.jsx)(Z, {
                            value: Ze.role,
                            onChange: (e) => Qe((t) => ({ ...t, role: e })),
                            options: [
                              { value: `agent`, label: `Agent de vânzări` },
                              { value: `admin`, label: `Administrator` },
                            ],
                          }),
                        }),
                        (0, z.jsx)(H, {
                          disabled: g,
                          children: `Creează contul`,
                        }),
                      ],
                    }),
                  I === `reset` &&
                    (0, z.jsxs)(z.Fragment, {
                      children: [
                        (0, z.jsx)(`p`, { children: $e.name }),
                        (0, z.jsx)(Q, {
                          label: `Parolă nouă`,
                          children: (0, z.jsx)(Hy, {
                            type: `password`,
                            autoComplete: `new-password`,
                            value: $e.password,
                            onChange: (e) =>
                              et((t) => ({ ...t, password: e.target.value })),
                          }),
                        }),
                        (0, z.jsx)(H, {
                          disabled: g || $e.password.length < 12,
                          onClick: () =>
                            Nt(async () => {
                              (await kS(`users/update`, {
                                id: $e.id,
                                password: $e.password,
                              }),
                                et({ id: ``, name: ``, password: `` }),
                                L(null),
                                F.success(`Parola a fost schimbată.`),
                                $e.id === i.user.id &&
                                  (r(!1), s(null), a(null)));
                            }),
                          children: `Schimbă parola`,
                        }),
                      ],
                    }),
                  I === `product` &&
                    (0, z.jsxs)(z.Fragment, {
                      children: [
                        (0, z.jsx)(Q, {
                          label: `Denumire`,
                          children: (0, z.jsx)(Hy, {
                            value: tt.name,
                            onChange: (e) =>
                              nt((t) => ({ ...t, name: e.target.value })),
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Familie`,
                          children: (0, z.jsx)(Z, {
                            value: tt.family,
                            onChange: (e) =>
                              nt((t) => ({
                                ...t,
                                family: e,
                                unit: [`pet`, `jars`].includes(e)
                                  ? `buc`
                                  : t.unit,
                              })),
                            options: Object.entries(gh).map(([e, t]) => ({
                              value: e,
                              label: t,
                            })),
                          }),
                        }),
                        (0, z.jsx)(Q, {
                          label: `Unitate`,
                          children: (0, z.jsx)(Z, {
                            disabled: [`pet`, `jars`].includes(tt.family),
                            value: tt.unit,
                            onChange: (e) => nt((t) => ({ ...t, unit: e })),
                            options: [`buc`, `kg`, `rolă`, `set`].map((e) => ({
                              value: e,
                              label: e,
                            })),
                          }),
                        }),
                        (0, z.jsx)(H, {
                          disabled: !tt.name.trim(),
                          onClick: () => {
                            (yt((e) =>
                              e.products.push({
                                id: gb(),
                                name: tt.name,
                                family: tt.family,
                                unit: tt.unit,
                                neck: ``,
                                grams: null,
                                volumeMl: null,
                                preformId: null,
                                capId:
                                  (tt.family === `jars` && o?.caps[0]?.id) ||
                                  null,
                                model: null,
                                formula: ``,
                                machine: ``,
                                hourlyOutput: null,
                                energyKw: null,
                                operators: null,
                                packUnits: null,
                                truckUnits: null,
                                packaging: `manual`,
                                packagingCost: null,
                                acquisition: null,
                                materialEurKg: null,
                                retailCap: null,
                                retailHandle: 0,
                                includePallet: !1,
                                active: !0,
                                reviewed: !1,
                                note: ``,
                                markup: {},
                              }),
                            ),
                              L(null),
                              l(`costs`),
                              F.success(
                                `Produs adăugat. Selectează-l în calculator și completează costurile.`,
                              ));
                          },
                          children: `Adaugă în catalog`,
                        }),
                      ],
                    }),
                  I === `compare` &&
                    me &&
                    (0, z.jsxs)(z.Fragment, {
                      children: [
                        (0, z.jsxs)(`p`, {
                          className: `muted`,
                          children: [me.edition.name, ` → `, i.edition.name],
                        }),
                        (0, z.jsxs)(Mh, {
                          children: [
                            (0, z.jsx)(Nh, {
                              children: (0, z.jsxs)(W, {
                                children: [
                                  (0, z.jsx)(G, { children: `Produs` }),
                                  (0, z.jsx)(G, {
                                    className: `num`,
                                    children: `Ediția comparată`,
                                  }),
                                  (0, z.jsx)(G, {
                                    className: `num`,
                                    children: `Ediția curentă`,
                                  }),
                                  (0, z.jsx)(G, {
                                    className: `num`,
                                    children: `Diferență`,
                                  }),
                                ],
                              }),
                            }),
                            (0, z.jsx)(Ph, {
                              children: Ct.map((e) => {
                                let t = me.products.find((t) => t.id === e.id);
                                return (0, z.jsxs)(
                                  W,
                                  {
                                    children: [
                                      (0, z.jsxs)(K, {
                                        children: [
                                          e.name,
                                          e.family === `pet` &&
                                            (0, z.jsxs)(`small`, {
                                              className: `cell-small`,
                                              children: [
                                                e.neck,
                                                ` · `,
                                                U(e.grams || 0, 2),
                                                ` g`,
                                              ],
                                            }),
                                        ],
                                      }),
                                      (0, z.jsx)(K, {
                                        className: `num`,
                                        children: t?.price.ok
                                          ? _h(t.price.display)
                                          : `—`,
                                      }),
                                      (0, z.jsx)(K, {
                                        className: `num`,
                                        children: e.price.ok
                                          ? _h(e.price.display)
                                          : `—`,
                                      }),
                                      (0, z.jsx)(K, {
                                        className: `num`,
                                        children:
                                          e.price.ok && t?.price.ok
                                            ? _h(
                                                e.price.display -
                                                  t.price.display,
                                              )
                                            : `—`,
                                      }),
                                    ],
                                  },
                                  e.id,
                                );
                              }),
                            }),
                          ],
                        }),
                      ],
                    }),
                ],
              }),
            }),
            (0, z.jsx)(Fh, {
              open: I === `publish`,
              edition: i.edition,
              busy: g,
              onClose: () => L(null),
              onReview: () => {
                (L(null), jt(`costs`));
              },
              onPublish: () =>
                Nt(async () => {
                  (await kS(`edition/publish`, {
                    id: i.edition.id,
                    revision: i.edition.revision,
                    confirm: !0,
                  }),
                    L(null),
                    await bt(),
                    F.success(`Ediția este activă pentru ofertele noi.`));
                }),
            }),
            (0, z.jsx)(OS, { richColors: !0, position: `bottom-right` }),
          ],
        })
      : (0, z.jsxs)(`div`, {
          className: `auth-layout`,
          children: [
            (0, z.jsxs)(`section`, {
              className: `auth-brand`,
              children: [
                (0, z.jsxs)(`div`, {
                  className: `auth-identity`,
                  children: [
                    (0, z.jsxs)(`div`, {
                      className: `brand`,
                      children: [
                        (0, z.jsx)(`img`, {
                          className: `brand-logo`,
                          src: `/logo-electric.svg`,
                          alt: `ELECTRIC`,
                        }),
                        (0, z.jsx)(`span`, { children: `POLITICĂ COMERCIALĂ` }),
                      ],
                    }),
                    (0, z.jsx)(Gx, {}),
                  ],
                }),
                (0, z.jsxs)(`div`, {
                  children: [
                    (0, z.jsx)(`p`, {
                      className: `eyebrow`,
                      children: `ELECTRIC SRL`,
                    }),
                    (0, z.jsxs)(`h1`, {
                      children: [
                        `Fiecare produs.`,
                        (0, z.jsx)(`br`, {}),
                        `Fiecare cost.`,
                        (0, z.jsx)(`br`, {}),
                        (0, z.jsx)(`span`, { children: `O ofertă clară.` }),
                      ],
                    }),
                    (0, z.jsxs)(`p`, {
                      children: [
                        `Un singur loc pentru costuri de producție,`,
                        (0, z.jsx)(`br`, {}),
                        `politici comerciale și ofertele echipei.`,
                      ],
                    }),
                    (0, z.jsxs)(`div`, {
                      className: `auth-pill`,
                      children: [
                        (0, z.jsx)(dt, { size: 18 }),
                        ` Acces individual · roluri separate`,
                      ],
                    }),
                  ],
                }),
                (0, z.jsx)(`footer`, {
                  children: `Fabricat în România. Din 1990.`,
                }),
              ],
            }),
            (0, z.jsx)(`section`, {
              className: `auth-form`,
              children: (0, z.jsxs)(`div`, {
                className: `auth-form-inner`,
                children: [
                  (0, z.jsx)(`div`, {
                    className: `auth-icon`,
                    children: (0, z.jsx)(qe, {}),
                  }),
                  (0, z.jsx)(`p`, {
                    className: `eyebrow`,
                    children: `SPAȚIUL ECHIPEI`,
                  }),
                  (0, z.jsx)(`h2`, {
                    children:
                      e === !1 ? `Activează platforma` : `Bine ai revenit`,
                  }),
                  (0, z.jsx)(`p`, {
                    className: `muted`,
                    children:
                      e === !1
                        ? `Creează contul administratorului. Ulterior poți adăuga conturile agenților.`
                        : `Intră în cont pentru a pregăti și consulta ofertele.`,
                  }),
                  e === null && !y
                    ? (0, z.jsxs)(`div`, {
                        className: `loading-state`,
                        children: [
                          (0, z.jsx)(Ke, { className: `spin` }),
                          `Se verifică accesul…`,
                        ],
                      })
                    : (0, z.jsxs)(`form`, {
                        onSubmit: Pt,
                        children: [
                          e === !1 &&
                            (0, z.jsxs)(z.Fragment, {
                              children: [
                                (0, z.jsx)(Q, {
                                  label: `Numele administratorului`,
                                  children: (0, z.jsx)(Hy, {
                                    required: !0,
                                    value: Ye.name,
                                    onChange: (e) =>
                                      Xe((t) => ({
                                        ...t,
                                        name: e.target.value,
                                      })),
                                    autoComplete: `name`,
                                  }),
                                }),
                                !ue &&
                                  (0, z.jsx)(Q, {
                                    label: `Cod de activare`,
                                    children: (0, z.jsx)(Hy, {
                                      type: `password`,
                                      required: !0,
                                      value: Ye.token,
                                      onChange: (e) =>
                                        Xe((t) => ({
                                          ...t,
                                          token: e.target.value,
                                        })),
                                    }),
                                  }),
                              ],
                            }),
                          (0, z.jsx)(Q, {
                            label: `Utilizator`,
                            children: (0, z.jsx)(Hy, {
                              required: !0,
                              autoComplete: `username`,
                              placeholder: `prenume.nume`,
                              value: Ye.username,
                              onChange: (e) =>
                                Xe((t) => ({ ...t, username: e.target.value })),
                            }),
                          }),
                          (0, z.jsx)(Q, {
                            label: `Parolă`,
                            hint: e === !1 ? `Minimum 12 caractere.` : void 0,
                            children: (0, z.jsx)(Hy, {
                              required: !0,
                              type: `password`,
                              minLength: e === !1 ? 12 : void 0,
                              autoComplete: e
                                ? `current-password`
                                : `new-password`,
                              value: Ye.password,
                              onChange: (e) =>
                                Xe((t) => ({ ...t, password: e.target.value })),
                            }),
                          }),
                          y &&
                            (0, z.jsx)(`div`, {
                              className: `error-banner`,
                              role: `alert`,
                              children: y,
                            }),
                          (0, z.jsxs)(H, {
                            className: `w-full`,
                            disabled: g || e === null,
                            children: [
                              g
                                ? (0, z.jsx)(Ke, { className: `spin` })
                                : (0, z.jsx)(Ee, {}),
                              e === !1
                                ? `Activează contul administrator`
                                : `Autentificare`,
                            ],
                          }),
                        ],
                      }),
                  e === !0 && (0, z.jsx)(lb, {}),
                  (0, z.jsx)(`p`, {
                    className: `auth-foot`,
                    children: e
                      ? `Pentru acces sau resetarea parolei, contactează administratorul ELECTRIC.`
                      : `Catalogul și costurile devin vizibile după activare.`,
                  }),
                ],
              }),
            }),
            (0, z.jsx)(OS, {}),
          ],
        })
  );
}
export { MS as App, wy as priceInUnit, Ty as sellingProduct, _y as computePrice };

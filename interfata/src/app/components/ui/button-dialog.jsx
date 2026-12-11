import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import * as React from 'react';
import { Slot as SlotPrimitive } from 'radix-ui';
const Slot = SlotPrimitive.Root;
import { Dialog as DialogPrimitive } from 'radix-ui';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CheckIcon, LoaderCircleIcon, SaveIcon, XIcon } from '../../icons';

export function cn(...e) {
  return twMerge(clsx(e));
}
export var falsyToString = (e) => (typeof e == 'boolean' ? `${e}` : e === 0 ? '0' : e),
  cx = clsx,
  cva = (e, t) => (n) => {
    if (t?.variants == null) return cx(e, n?.class, n?.className);
    let { variants: r, defaultVariants: i } = t,
      a = Object.keys(r).map((e) => {
        let t = n?.[e],
          a = i?.[e];
        if (t === null) return null;
        let o = falsyToString(t) || falsyToString(a);
        return r[e][o];
      }),
      o =
        n &&
        Object.entries(n).reduce((e, t) => {
          let [n, r] = t;
          return (r === void 0 || (e[n] = r), e);
        }, {});
    return cx(
      e,
      a,
      t?.compoundVariants?.reduce((e, t) => {
        let { class: n, className: r, ...a } = t;
        return Object.entries(a).every((e) => {
          let [t, n] = e;
          return Array.isArray(n)
            ? n.includes(
                {
                  ...i,
                  ...o,
                }[t],
              )
            : {
                ...i,
                ...o,
              }[t] === n;
        })
          ? [...e, n, r]
          : e;
      }, []),
      n?.class,
      n?.className,
    );
  },
  buttonVariants = cva(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    {
      variants: {
        variant: {
          default: 'bg-primary text-primary-foreground hover:bg-primary/90',
          destructive:
            'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40',
          outline:
            'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
          secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
          ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
          link: 'text-primary underline-offset-4 hover:underline',
        },
        size: {
          default: 'h-9 px-4 py-2 has-[>svg]:px-3',
          xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
          sm: 'h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5',
          lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
          icon: 'size-9',
          'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
          'icon-sm': 'size-8',
          'icon-lg': 'size-10',
        },
      },
      defaultVariants: {
        variant: 'default',
        size: 'default',
      },
    },
  );
export function Button({
  className: e,
  variant: t = 'default',
  size: n = 'default',
  asChild: r = false,
  ...i
}) {
  return jsx(r ? Slot : 'button', {
    'data-slot': 'button',
    'data-variant': t,
    'data-size': n,
    className: cn(
      buttonVariants({
        variant: t,
        size: n,
        className: e,
      }),
    ),
    ...i,
  });
}
export function Dialog({ ...e }) {
  return <DialogPrimitive.Root data-slot="dialog" {...e} />;
}
export function DialogPortal({ ...e }) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...e} />;
}
export function DialogOverlay({ className: e, ...t }) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        e,
      )}
      {...t}
    />
  );
}
/**
 * 2.23.0 · Bara de sus a ferestrelor: acțiunea principală („Salvează”, „Adaugă”, „Aplică”…) și butonul de închidere
 * rămân vizibile sus când conținutul se derulează (fereastra se derulează ea însăși; bara, poziționată în ea, este
 * mutată cu cât s-a derulat). Acțiunea principală este butonul marcat `data-dialog-primary` sau, altfel, ultimul buton
 * principal din fereastră (fără „Gata”, „Renunță”, „Închide”); butonul de sus îl apasă pe acela. În ferestrele care
 * modifică ediția (`saveScope="edition"`) și oriunde există modificări nesalvate ale ediției, „Salvează” salvează ediția.
 */
var saveState = null,
  saveFn = null,
  saveSubs = new Set();
/** App: starea salvării ediției pentru ferestre (administrator, ediția de lucru). */
export function setDialogSave({ enabled, dirty, busy, save }) {
  saveFn = save;
  if (saveState && saveState.enabled === enabled && saveState.dirty === dirty && saveState.busy === busy)
    return;
  saveState = { enabled, dirty, busy, save: () => saveFn?.() };
  saveSubs.forEach((f) => f());
}
function useDialogSave() {
  return React.useSyncExternalStore(
    (cb) => (saveSubs.add(cb), () => saveSubs.delete(cb)),
    () => saveState,
  );
}

var NOT_PRIMARY = /^(gata|renunț|renunt|închide|inchide|înapoi|inapoi|anuleaz)/i;

function findPrimary(content, bar, auto) {
  let visible = (b) => !bar.contains(b) && b.offsetParent !== null && !b.closest('[hidden]'),
    marked = [...content.querySelectorAll('[data-dialog-primary]')].filter(visible);
  if (marked.length || !auto) return marked[marked.length - 1] || null;
  let found = [...content.querySelectorAll('[data-slot=button][data-variant=default]')].filter(
    (b) => visible(b) && b.dataset.size !== 'icon' && !NOT_PRIMARY.test((b.textContent || '').trim()),
  );
  return found[found.length - 1] || null;
}

function syncBar(content, bar, proxy, ref, auto) {
  if (!content || !bar || !proxy) return;
  let b = findPrimary(content, bar, auto);
  ref.current = b;
  let on = !!b,
    label = b
      ? (b.getAttribute('data-dialog-primary') || b.textContent || '').replace(/\s+/g, ' ').trim()
      : '',
    dis = !!b?.disabled;
  on !== proxy.hasAttribute('data-on') &&
    (on ? proxy.setAttribute('data-on', '') : proxy.removeAttribute('data-on'));
  on !== bar.hasAttribute('data-primary') &&
    (on ? bar.setAttribute('data-primary', '') : bar.removeAttribute('data-primary'));
  proxy.textContent !== label && (proxy.textContent = label);
  proxy.disabled !== dis && (proxy.disabled = dis);
  b?.getAttribute('data-variant') === 'destructive'
    ? proxy.setAttribute('data-destructive', '')
    : proxy.hasAttribute('data-destructive') && proxy.removeAttribute('data-destructive');
}

function keepBarVisible(ev, bar) {
  if (!bar || ev.target !== ev.currentTarget) return;
  let y = ev.currentTarget.scrollTop;
  bar.style.transform = y > 0 ? 'translateY(' + y + 'px)' : '';
  y > 0 ? bar.setAttribute('data-floating', '') : bar.removeAttribute('data-floating');
}

export function DialogContent({
  className: e,
  children: t,
  showCloseButton: n = true,
  saveScope,
  autoPrimary = true,
  onScroll,
  ...r
}) {
  let barRef = React.useRef(null),
    proxyRef = React.useRef(null),
    primaryRef = React.useRef(null),
    observer = React.useRef(null),
    autoRef = React.useRef(autoPrimary),
    save = useDialogSave(),
    // Salvarea ediției: în ferestrele de editare a ediției mereu (inactivă când nu e nimic de salvat), în celelalte
    // doar când există modificări nesalvate și fereastra nu are o acțiune proprie.
    showSave = !!save?.enabled && (saveScope === 'edition' || save.dirty),
    contentRef = React.useCallback((node) => {
      observer.current?.disconnect();
      observer.current = null;
      if (!node) return;
      let run = () => syncBar(node, barRef.current, proxyRef.current, primaryRef, autoRef.current);
      run();
      observer.current = new MutationObserver(run);
      observer.current.observe(node, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['disabled', 'data-dialog-primary', 'hidden', 'class'],
      });
    }, []);
  autoRef.current = autoPrimary;
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={contentRef}
        data-slot="dialog-content"
        onScroll={(ev) => (onScroll?.(ev), keepBarVisible(ev, barRef.current))}
        className={cn(
          'fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:max-w-lg',
          e,
        )}
        {...r}
      >
        {t}
        {(n || showSave) && (
          <div ref={barRef} data-slot="dialog-topbar" data-save={showSave ? '' : undefined}>
            <button
              ref={proxyRef}
              type="button"
              className="dt-primary"
              data-dialog-proxy
              // Dublura de sus a butonului principal: cititoarele de ecran și tastatura folosesc butonul original.
              aria-hidden="true"
              tabIndex={-1}
              onClick={() => primaryRef.current?.click()}
            />
            {showSave && (
              <button
                type="button"
                className="dt-save"
                data-dialog-save
                aria-label={save.dirty ? 'Salvează ediția' : 'Ediția este salvată'}
                disabled={!save.dirty || save.busy}
                onClick={() => save.save()}
              >
                {save.busy ? (
                  <LoaderCircleIcon className="spin" />
                ) : save.dirty ? (
                  <SaveIcon />
                ) : (
                  <CheckIcon />
                )}
                {save.dirty ? 'Salvează' : 'Salvat'}
              </button>
            )}
            {n && (
              <DialogPrimitive.Close
                data-slot="dialog-close"
                className="rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
              >
                <XIcon />
                <span className="sr-only">Închide</span>
              </DialogPrimitive.Close>
            )}
          </div>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}
export function DialogHeader({ className: e, ...t }) {
  return (
    <div data-slot="dialog-header" className={cn('flex flex-col gap-2 text-center sm:text-left', e)} {...t} />
  );
}
export function DialogFooter({ className: e, showCloseButton: t = false, children: n, ...r }) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', e)}
      {...r}
    >
      {n}
      {t && (
        <DialogPrimitive.Close asChild={true}>
          <Button variant="outline">Închide</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}
export function DialogTitle({ className: e, ...t }) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg leading-none font-semibold', e)}
      {...t}
    />
  );
}
export function DialogDescription({ className: e, ...t }) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-sm text-muted-foreground', e)}
      {...t}
    />
  );
}

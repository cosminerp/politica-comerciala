import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import * as React from 'react';
import { Toaster as SonnerToaster } from 'sonner';
import { Slot as SlotPrimitive } from 'radix-ui';
const Slot = SlotPrimitive.Root;
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Tooltip as TooltipPrimitive } from 'radix-ui';
import {
  ArchiveIcon,
  ChartPieIcon,
  ClipboardCheckIcon,
  ContactIcon,
  CircleCheckIcon,
  CoinsIcon,
  DatabaseBackupIcon,
  FactoryIcon,
  FileTextIcon,
  HouseIcon,
  InfoIcon,
  LayersIcon,
  LoaderCircleIcon,
  MailIcon,
  OctagonXIcon,
  PackageIcon,
  PanelLeftIcon,
  RotateCcwClockIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  TriangleAlertIcon,
  TruckIcon,
  UsersIcon,
  UserKeyIcon,
  XIcon,
  ActivityIcon,
  FileCheckIcon,
} from '../../icons';
import { Button, cn, cva } from './button-dialog';
import { apiRequest } from '../../lib/format';

export function EmptyState({ className: e, ...t }) {
  return (
    <div
      data-slot="empty"
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center justify-center gap-6 rounded-lg border-dashed p-6 text-center text-balance md:p-12',
        e,
      )}
      {...t}
    />
  );
}
export var appVersion = '2.27.0';
export function AppVersionBadge({ compact: e = false }) {
  return (
    <span
      className={e ? 'app-version app-version-mobile' : 'app-version'}
      aria-label={`Versiunea aplicației ${appVersion}`}
    >
      <span>Versiune aplicație</span>
      <b>v{appVersion}</b>
    </span>
  );
}
export var mobileBreakpoint = 768;
export function useIsMobile() {
  let [e, t] = React.useState(void 0);
  return (
    React.useEffect(() => {
      let e = window.matchMedia(`(max-width: ${mobileBreakpoint - 1}px)`),
        n = () => {
          t(window.innerWidth < mobileBreakpoint);
        };
      return (
        e.addEventListener('change', n),
        t(window.innerWidth < mobileBreakpoint),
        () => e.removeEventListener('change', n)
      );
    }, []),
    !!e
  );
}
export function Sheet({ ...e }) {
  return <DialogPrimitive.Root data-slot="sheet" {...e} />;
}
export function SheetPortal({ ...e }) {
  return <DialogPrimitive.Portal data-slot="sheet-portal" {...e} />;
}
export function SheetOverlay({ className: e, ...t }) {
  return (
    <DialogPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        e,
      )}
      {...t}
    />
  );
}
export function SheetContent({
  className: e,
  children: t,
  side: n = 'right',
  showCloseButton: r = true,
  ...i
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          'fixed z-50 flex flex-col gap-4 bg-background shadow-lg transition ease-in-out data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:duration-500',
          n === 'right' &&
            'inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm',
          n === 'left' &&
            'inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm',
          n === 'top' &&
            'inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
          n === 'bottom' &&
            'inset-x-0 bottom-0 h-auto border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
          e,
        )}
        {...i}
      >
        {t}
        {r && (
          <DialogPrimitive.Close className="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-secondary">
            <XIcon className="size-4" />
            <span className="sr-only">Închide</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </SheetPortal>
  );
}
export function SheetHeader({ className: e, ...t }) {
  return <div data-slot="sheet-header" className={cn('flex flex-col gap-1.5 p-4', e)} {...t} />;
}
export function SheetTitle({ className: e, ...t }) {
  return (
    <DialogPrimitive.Title
      data-slot="sheet-title"
      className={cn('font-semibold text-foreground', e)}
      {...t}
    />
  );
}
export function SheetDescription({ className: e, ...t }) {
  return (
    <DialogPrimitive.Description
      data-slot="sheet-description"
      className={cn('text-sm text-muted-foreground', e)}
      {...t}
    />
  );
}
export function TooltipProvider({ delayDuration: e = 0, ...t }) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delayDuration={e} {...t} />;
}
export function Tooltip({ ...e }) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...e} />;
}
export function TooltipTrigger({ ...e }) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...e} />;
}
export function TooltipContent({ className: e, sideOffset: t = 0, children: n, ...r }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={t}
        className={cn(
          'z-50 w-fit origin-(--radix-tooltip-content-transform-origin) animate-in rounded-md bg-foreground px-3 py-1.5 text-xs text-balance text-background fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
          e,
        )}
        {...r}
      >
        {n}
        <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}
export var sidebarCookieName = 'sidebar_state',
  sidebarCookieMaxAge = 3600 * 24 * 7,
  sidebarWidth = '16rem',
  sidebarWidthMobile = '18rem',
  sidebarWidthIcon = '3rem',
  sidebarKeyboardShortcut = 'b',
  SidebarContext = React.createContext(null);
export function useSidebar() {
  let e = React.useContext(SidebarContext);
  if (!e) throw Error('useSidebar must be used within a SidebarProvider.');
  return e;
}
export function SidebarProvider({
  defaultOpen: e = true,
  open: t,
  onOpenChange: n,
  className: r,
  style: i,
  children: a,
  ...o
}) {
  let s = useIsMobile(),
    [c, l] = React.useState(false),
    [u, d] = React.useState(e),
    f = t ?? u,
    p = React.useCallback(
      (e) => {
        let t = typeof e == 'function' ? e(f) : e;
        (n ? n(t) : d(t),
          (document.cookie = `${sidebarCookieName}=${t}; path=/; max-age=${sidebarCookieMaxAge}`));
      },
      [n, f],
    ),
    m = React.useCallback(() => (s ? l((e) => !e) : p((e) => !e)), [s, p, l]);
  React.useEffect(() => {
    let e = (e) => {
      e.key === sidebarKeyboardShortcut && (e.metaKey || e.ctrlKey) && (e.preventDefault(), m());
    };
    return (window.addEventListener('keydown', e), () => window.removeEventListener('keydown', e));
  }, [m]);
  let h = f ? 'expanded' : 'collapsed',
    g = React.useMemo(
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
  return (
    <SidebarContext.Provider value={g}>
      <TooltipProvider delayDuration={0}>
        <div
          data-slot="sidebar-wrapper"
          style={{
            '--sidebar-width': sidebarWidth,
            '--sidebar-width-icon': sidebarWidthIcon,
            ...i,
          }}
          className={cn('group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar', r)}
          {...o}
        >
          {a}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
}
export function Sidebar({
  side: e = 'left',
  variant: t = 'sidebar',
  collapsible: n = 'offcanvas',
  className: r,
  children: i,
  ...a
}) {
  let { isMobile: o, state: s, openMobile: c, setOpenMobile: l } = useSidebar();
  return n === 'none' ? (
    <div
      data-slot="sidebar"
      className={cn('flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground', r)}
      {...a}
    >
      {i}
    </div>
  ) : o ? (
    <Sheet open={c} onOpenChange={l} {...a}>
      <SheetContent
        data-sidebar="sidebar"
        data-slot="sidebar"
        data-mobile="true"
        className="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden"
        style={{
          '--sidebar-width': sidebarWidthMobile,
        }}
        side={e}
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Sidebar</SheetTitle>
          <SheetDescription>Displays the mobile sidebar.</SheetDescription>
        </SheetHeader>
        <div className="flex h-full w-full flex-col">{i}</div>
      </SheetContent>
    </Sheet>
  ) : (
    <div
      className="group peer hidden text-sidebar-foreground md:block"
      data-state={s}
      data-collapsible={s === 'collapsed' ? n : ''}
      data-variant={t}
      data-side={e}
      data-slot="sidebar"
    >
      <div
        data-slot="sidebar-gap"
        className={cn(
          'relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear',
          'group-data-[collapsible=offcanvas]:w-0',
          'group-data-[side=right]:rotate-180',
          t === 'floating' || t === 'inset'
            ? 'group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]'
            : 'group-data-[collapsible=icon]:w-(--sidebar-width-icon)',
        )}
      />
      <div
        data-slot="sidebar-container"
        className={cn(
          'fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear md:flex',
          e === 'left'
            ? 'left-0 group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)]'
            : 'right-0 group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]',
          t === 'floating' || t === 'inset'
            ? 'p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]'
            : 'group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l',
          r,
        )}
        {...a}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="flex h-full w-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:border group-data-[variant=floating]:border-sidebar-border group-data-[variant=floating]:shadow-sm"
        >
          {i}
        </div>
      </div>
    </div>
  );
}
export function SidebarTrigger({ className: e, onClick: t, ...n }) {
  let { toggleSidebar: r } = useSidebar();
  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon"
      className={cn('size-7', e)}
      onClick={(e) => {
        (t?.(e), r());
      }}
      {...n}
    >
      <PanelLeftIcon />
      <span className="sr-only">Deschide sau închide meniul</span>
    </Button>
  );
}
export function SidebarInset({ className: e, ...t }) {
  return (
    <main
      data-slot="sidebar-inset"
      className={cn(
        'relative flex w-full flex-1 flex-col bg-background',
        'md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2',
        e,
      )}
      {...t}
    />
  );
}
export function SidebarHeader({ className: e, ...t }) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn('flex flex-col gap-2 p-2', e)}
      {...t}
    />
  );
}
export function SidebarFooter({ className: e, ...t }) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn('flex flex-col gap-2 p-2', e)}
      {...t}
    />
  );
}
export function SidebarContent({ className: e, ...t }) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-2 overflow-auto group-data-[collapsible=icon]:overflow-hidden',
        e,
      )}
      {...t}
    />
  );
}
export function SidebarMenu({ className: e, ...t }) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn('flex w-full min-w-0 flex-col gap-1', e)}
      {...t}
    />
  );
}
export function SidebarMenuItem({ className: e, ...t }) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn('group/menu-item relative', e)}
      {...t}
    />
  );
}
export var sidebarMenuButtonVariants = cva(
  'peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-[state=open]:hover:bg-sidebar-accent data-[state=open]:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        outline:
          'bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]',
      },
      size: {
        default: 'h-8 text-sm',
        sm: 'h-7 text-xs',
        lg: 'h-12 text-sm group-data-[collapsible=icon]:p-0!',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);
export function SidebarMenuButton({
  asChild: e = false,
  isActive: t = false,
  variant: n = 'default',
  size: r = 'default',
  tooltip: i,
  className: a,
  ...o
}) {
  let s = e ? Slot : 'button',
    { isMobile: c, state: l } = useSidebar(),
    u = jsx(s, {
      'data-slot': 'sidebar-menu-button',
      'data-sidebar': 'menu-button',
      'data-size': r,
      'data-active': t,
      className: cn(
        sidebarMenuButtonVariants({
          variant: n,
          size: r,
        }),
        a,
      ),
      ...o,
    });
  return i
    ? (typeof i == 'string' &&
        (i = {
          children: i,
        }),
      (
        <Tooltip>
          <TooltipTrigger asChild={true}>{u}</TooltipTrigger>
          <TooltipContent side="right" align="center" hidden={l !== 'collapsed' || c} {...i} />
        </Tooltip>
      ))
    : u;
}
export var applyThemeScript = (e, t, n, r, i, a, o, s) => {
    let c = document.documentElement,
      l = ['light', 'dark'];
    function u(t) {
      ((Array.isArray(e) ? e : [e]).forEach((e) => {
        let n = e === 'class',
          r = n && a ? i.map((e) => a[e] || e) : i;
        n ? (c.classList.remove(...r), c.classList.add(a && a[t] ? a[t] : t)) : c.setAttribute(e, t);
      }),
        d(t));
    }
    function d(e) {
      s && l.includes(e) && (c.style.colorScheme = e);
    }
    function f() {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    if (r) u(r);
    else
      try {
        let e = localStorage.getItem(t) || n;
        u(o && e === 'system' ? f() : e);
      } catch {}
  },
  ThemeContext = React.createContext(void 0),
  defaultThemeContext = {
    setTheme: (e) => {},
    themes: [],
  },
  useTheme = () => React.useContext(ThemeContext) ?? defaultThemeContext;
React.memo(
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
    return React.createElement('script', {
      ...l,
      suppressHydrationWarning: true,
      nonce: typeof window > 'u' ? c : '',
      dangerouslySetInnerHTML: {
        __html: `(${applyThemeScript.toString()})(${u})`,
      },
    });
  },
);
export var Toaster = ({ ...e }) => {
    let { theme: t = 'system' } = useTheme();
    return (
      <SonnerToaster
        theme={t}
        className="toaster group"
        icons={{
          success: <CircleCheckIcon className="size-4" />,
          info: <InfoIcon className="size-4" />,
          warning: <TriangleAlertIcon className="size-4" />,
          error: <OctagonXIcon className="size-4" />,
          loading: <LoaderCircleIcon className="size-4 animate-spin" />,
        }}
        style={{
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        }}
        {...e}
      />
    );
  },
  apiCall = apiRequest,
  formatDateRo = (e) => new Date(e).toLocaleDateString('ro-RO'),
  navItems = [
    {
      id: 'overview',
      label: 'Privire de ansamblu',
      icon: HouseIcon,
      admin: true,
    },
    {
      id: 'expenses',
      label: 'Cheltuieli',
      icon: CoinsIcon,
      admin: true,
    },
    {
      id: 'preforms',
      label: 'Preforme & furnizori',
      icon: TruckIcon,
      admin: true,
    },
    {
      id: 'machines',
      label: 'Utilaje',
      icon: FactoryIcon,
      admin: true,
    },
    {
      id: 'flexible',
      label: 'Ambalaje flexibile',
      icon: LayersIcon,
      admin: true,
    },
    {
      id: 'costs',
      label: 'Produse',
      icon: PackageIcon,
      admin: true,
    },
    {
      id: 'purchases',
      label: 'Costuri de achiziție',
      icon: ShoppingBagIcon,
      admin: true,
    },

    {
      id: 'policies',
      label: 'Politici comerciale',
      icon: SlidersHorizontalIcon,
      admin: true,
    },
    {
      id: 'analysis',
      label: 'Fișa de calcul',
      icon: ChartPieIcon,
      admin: true,
    },
    {
      id: 'versions',
      label: 'Versiuni & istoric',
      icon: RotateCcwClockIcon,
      admin: true,
    },
    {
      id: 'transfer',
      label: 'Export & import',
      icon: DatabaseBackupIcon,
      admin: true,
    },
    {
      id: 'assistant',
      label: 'Asistent ofertare',
      icon: SparklesIcon,
    },
    {
      id: 'catalog',
      label: 'Prețuri & ofertare',
      icon: FileTextIcon,
    },
    {
      id: 'offers',
      label: 'Oferte salvate',
      icon: ArchiveIcon,
    },
    {
      id: 'negotiations',
      label: 'Prețuri negociate',
      icon: CoinsIcon,
      admin: true,
    },
    {
      id: 'clients',
      label: 'Clienți',
      icon: ContactIcon,
    },
    {
      id: 'accounts',
      label: 'Conturi și acces',
      icon: UserKeyIcon,
      admin: true,
    },
    {
      id: 'team',
      label: 'Echipă & acces',
      icon: UsersIcon,
      admin: true,
    },
    {
      id: 'email',
      label: 'E-mail & documente',
      icon: MailIcon,
      admin: true,
    },
    {
      id: 'verify',
      label: 'Verificare date & calcule',
      icon: ShieldCheckIcon,
      admin: true,
    },
    // Achiziții (2.10.0): vizibile colegilor cu rol în achiziții (Echipă & acces).
    { id: 'ach-home', label: 'Achiziții', icon: ShoppingBagIcon, ach: true },
    { id: 'ach-orders', label: 'Comenzi la furnizori', icon: ClipboardCheckIcon, ach: true },
    { id: 'ach-suppliers', label: 'Furnizori', icon: TruckIcon, ach: true },
    { id: 'ach-products', label: 'Materiale & produse', icon: PackageIcon, ach: true },
    { id: 'ach-prices', label: 'Prețuri furnizori', icon: CoinsIcon, ach: true },
    { id: 'ach-reports', label: 'Rapoarte achiziții', icon: ChartPieIcon, ach: true },
    { id: 'ach-settings', label: 'Setări achiziții', icon: SlidersHorizontalIcon, ach: true, achAdmin: true },
    // Documente (2.20.0; 2.24.0 cu subcapitole): responsabilul cu documentația și administratorii (Echipă & acces).
    {
      id: 'doc-home',
      label: 'Dosarele produselor',
      icon: FileCheckIcon,
      docs: true,
      section: 'Documentație tehnică',
    },
    { id: 'doc-templates', label: 'Șabloane', icon: LayersIcon, docs: true, section: 'Documentație tehnică' },
    {
      id: 'doc-reports',
      label: 'Rapoarte de încercări',
      icon: ShieldCheckIcon,
      docs: true,
      section: 'Documentație tehnică',
    },
    {
      id: 'doc-general',
      label: 'Documente generale',
      icon: ArchiveIcon,
      docs: true,
      section: 'Documentație tehnică',
    },
    {
      id: 'doc-contracts',
      label: 'Contracte',
      icon: FileTextIcon,
      docs: true,
      section: 'Contracte și clienți',
    },
    {
      id: 'doc-clients',
      label: 'Documentele clienților',
      icon: UsersIcon,
      docs: true,
      section: 'Contracte și clienți',
    },
    {
      id: 'doc-log',
      label: 'Jurnalul descărcărilor',
      icon: ActivityIcon,
      docs: true,
      section: 'Jurnal și setări',
    },
    {
      id: 'doc-settings',
      label: 'Setări documente',
      icon: SlidersHorizontalIcon,
      docs: true,
      section: 'Jurnal și setări',
    },
  ];

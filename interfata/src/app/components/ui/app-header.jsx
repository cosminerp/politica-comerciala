import * as React from 'react';
import { DropdownMenu } from 'radix-ui';
import {
  ChevronDownIcon,
  CoinsIcon,
  ContactIcon,
  FileCheckIcon,
  FileTextIcon,
  HouseIcon,
  LogOutIcon,
  MenuIcon,
  SettingsIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
} from '../../icons';
import { Sheet, SheetContent, SheetDescription, SheetTitle, appVersion } from './sidebar';
import { SECTIONS, familyNames, flexFamilyList } from '../../lib/format';

// 2.13.0 · Antetul aplicației, ca în Salesforce / Oracle: bara albă cu logo-ul, numele aplicației și contul,
// dedesubt meniul pe file (grupele cu mai multe pagini se deschid ca listă). Pe ecranele înguste: meniul ☰.
// Bara cu file rămâne lipită sus la derulare; pagina se derulează o singură dată, până la capăt.

// 2.15.0 · Ordinea fluxului de lucru: întâi costurile (cât ne costă), apoi politica comercială (cum vindem), achizițiile
// (cât plătim față de politică), ofertarea (prețuri către clienți din ediția activă), clienții (dosare, comenzi, portal)
// și administrarea. Fiecare secție folosește doar ce s-a stabilit în secțiunile dinaintea ei.
// 2.21.0 · Fiecare filă are pictograma ei (tema platformei Injecție).
export var NAV_GROUPS = [
  { key: 'home', label: 'Privire de ansamblu', icon: HouseIcon, ids: ['overview'] },
  {
    key: 'costs',
    label: 'Costuri',
    icon: CoinsIcon,
    ids: ['expenses', 'preforms', 'machines', 'flexible', 'costs', 'purchases'],
  },
  {
    key: 'policy',
    label: 'Politică comercială',
    icon: SlidersHorizontalIcon,
    // 2.23.0: asistentul de formule este ascuns (formulele se scriu în produs / familie).
    ids: ['policies', 'analysis', 'versions'],
  },
  {
    key: 'ach',
    label: 'Achiziții',
    icon: ShoppingBagIcon,
    ids: [
      'ach-home',
      'ach-orders',
      'ach-suppliers',
      'ach-products',
      'ach-prices',
      'ach-reports',
      'ach-settings',
    ],
  },
  {
    key: 'sales',
    label: 'Ofertare',
    icon: FileTextIcon,
    ids: ['assistant', 'catalog', 'offers', 'negotiations'],
  },
  { key: 'clients', label: 'Clienți', icon: ContactIcon, ids: ['clients'] },
  // 2.24.0: „Documente”, cu subcapitolele: documentația tehnică a produselor, contractele și documentele clienților.
  {
    key: 'docs',
    label: 'Documente',
    icon: FileCheckIcon,
    ids: [
      'doc-home',
      'doc-templates',
      'doc-reports',
      'doc-general',
      'doc-contracts',
      'doc-clients',
      'doc-log',
      'doc-settings',
    ],
  },
  {
    key: 'admin',
    label: 'Administrare',
    icon: SettingsIcon,
    ids: ['accounts', 'team', 'email', 'transfer', 'verify'],
  },
];

// Submeniurile: filele / vederile fiecărei pagini, afișate în meniu sub pagina lor. `key`: ținta din pagină (useFocus).
export var NAV_SUBS = {
  expenses: {
    key: 'tab',
    items: [
      ['staff', 'Personal'],
      ['energy', 'Energie'],
      ['materials', 'Materii prime & rețete'],
      ['packaging', 'Ambalaje'],
      ['loads', 'Transport · cantități'],
      ['freight', 'Transport · costuri'],
      ['general', 'Curs & costuri generale'],
    ],
  },
  preforms: {
    key: 'tab',
    items: [
      ['preforms', 'Tabel preforme'],
      ['suppliers', 'Furnizori & tarife'],
      ['caps', 'Capace de borcane'],
      ['retail', 'Capace & mânere PF'],
    ],
  },
  // Produse: familiile, în ordinea secțiilor de producție, cu denumirile curente (redenumibile).
  // 2.18.0: sub „Ambalaje flexibile”, familiile flexibile (Folii, Saci, Pungi, Sacoșe…).
  costs: {
    key: 'section',
    get items() {
      return SECTIONS.flatMap((x) => x.families).flatMap((f) => [
        [f, familyNames[f]],
        ...(f === 'film' ? flexFamilyList.map((x) => ['film:' + x.id, '· ' + x.name]) : []),
      ]);
    },
  },
  policies: {
    key: 'tab',
    items: [
      ['category', 'Categorii de clienți'],
      ['counties', 'Județe'],
      ['products', 'Adaos pe produs'],
      ['quantities', 'Cantități'],
      ['tiers', 'Încadrare clienți'],
    ],
  },
  'ach-orders': {
    key: 'view',
    items: [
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
    ],
  },
  'ach-prices': {
    key: 'tab',
    items: [
      ['activ', 'Active'],
      ['propus', 'Propuse de furnizori'],
      ['expira', 'Expiră în 14 zile'],
      ['arhivat', 'Arhivate'],
      ['respins', 'Respinse'],
      ['toate', 'Toate'],
    ],
  },
};

/** Fila / vederea deschisă acum în fiecare pagină (o anunță paginile, vezi lib/focus.js → useSubnav). */
function useSubnavState() {
  let [cur, setCur] = React.useState({});
  React.useEffect(() => {
    let on = (e) =>
      setCur((c) => (c[e.detail.page] === e.detail.value ? c : { ...c, [e.detail.page]: e.detail.value }));
    window.addEventListener('electric-subnav', on);
    return () => window.removeEventListener('electric-subnav', on);
  }, []);
  return cur;
}

/** Grupele vizibile pentru utilizator; `flat` = paginile apar direct ca file (fără listă). */
export function navGroups(items, isAdmin) {
  let byId = Object.fromEntries(items.map((i) => [i.id, i])),
    groups = NAV_GROUPS.map((g) => ({ ...g, items: g.ids.map((id) => byId[id]).filter(Boolean) })).filter(
      (g) => g.items.length,
    );
  // Agenții au puține pagini: ofertarea și clienții direct pe file; un cont doar pentru achiziții vede achizițiile pe file.
  return groups.map((g) => ({
    ...g,
    flat: g.items.length === 1 || groups.length === 1 || (!isAdmin && g.key !== 'ach' && g.key !== 'docs'),
  }));
}

function Count({ b }) {
  if (!b || !b.n) return null;
  return (
    <small className={'app-count' + (b.hot ? ' hot' : '')} title={b.title}>
      {b.n}
    </small>
  );
}

function useChromeSize(barRef, tabsRef) {
  React.useLayoutEffect(() => {
    let set = () => {
      let bar = barRef.current?.offsetHeight || 0,
        tabs = tabsRef.current && tabsRef.current.offsetParent !== null ? tabsRef.current.offsetHeight : 0,
        root = document.documentElement.style;
      // Ce rămâne lipit sus la derulare: bara cu file (desktop) sau bara cu ☰ (telefon, tabletă).
      root.setProperty('--sticky-top', (tabs || bar) + 'px');
      root.setProperty('--app-chrome', bar + tabs + 'px');
    };
    set();
    let ro = new ResizeObserver(set);
    barRef.current && ro.observe(barRef.current);
    tabsRef.current && ro.observe(tabsRef.current);
    window.addEventListener('resize', set);
    return () => (ro.disconnect(), window.removeEventListener('resize', set));
  }, []);
}

export function AppHeader({ items, isAdmin, page, onNavigate, badge, appName, right, user, onLogout, home }) {
  let [open, setOpen] = React.useState(false),
    barRef = React.useRef(null),
    tabsRef = React.useRef(null),
    groups = navGroups(items, isAdmin),
    cur = useSubnavState(),
    go = (id, sub) => (setOpen(false), onNavigate(id, sub)),
    subActive = (id, k) => page === id && cur[id] === k,
    initials = (user.name || '?').slice(0, 2).toUpperCase();
  useChromeSize(barRef, tabsRef);
  return (
    <>
      <div className="app-bar" ref={barRef}>
        <button
          type="button"
          className="app-burger"
          data-sidebar="trigger"
          aria-label="Meniu"
          onClick={() => setOpen(true)}
        >
          <MenuIcon size={20} />
        </button>
        <button
          type="button"
          className="app-brand"
          onClick={() => (home || items[0]?.id) && go(home || items[0].id)}
          aria-label="Pagina de start"
        >
          <img className="app-logo" src="logo-electric.svg" alt="ELECTRIC" />
        </button>
        <span className="app-name">
          {appName}
          <small className="app-ver" aria-label={'Versiunea aplicației ' + appVersion}>
            v{appVersion}
          </small>
        </span>
        <div className="app-bar-right">
          {right}
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger asChild>
              <button type="button" className="app-user" aria-label="Contul meu">
                <span className="app-avatar">{initials}</span>
                <span className="app-user-text">
                  <b>{user.name}</b>
                  <small>{user.role}</small>
                </span>
                <ChevronDownIcon size={14} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                className="app-menu"
                align="end"
                sideOffset={4}
                onCloseAutoFocus={(e) => e.preventDefault()}
              >
                <div className="app-menu-head">
                  <b>{user.name}</b>
                  <small>{user.role}</small>
                  {user.note && <small className="app-menu-note">{user.note}</small>}
                </div>
                <DropdownMenu.Separator className="app-menu-sep" />
                <DropdownMenu.Item className="app-menu-item" onSelect={onLogout} aria-label="Deconectare">
                  <LogOutIcon size={15} />
                  <span>Deconectare</span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
      <nav className="app-tabs" aria-label="Meniu principal" ref={tabsRef}>
        {groups.map((g) => {
          let active = g.items.some((i) => i.id === page);
          if (g.flat)
            return g.items.map((i) => (
              <button
                key={i.id}
                type="button"
                className={'app-tab' + (i.id === page ? ' active' : '')}
                data-sidebar="menu-button"
                data-active={i.id === page}
                aria-current={i.id === page ? 'page' : undefined}
                onClick={() => go(i.id)}
              >
                <i.icon size={15} className="app-tab-icon" />
                <span>{i.label}</span>
                <Count b={badge(i.id)} />
              </button>
            ));
          let hot = g.items.reduce((s, i) => s + (badge(i.id)?.hot ? badge(i.id).n : 0), 0);
          return (
            // 2.19.0: fără blocarea paginii (modal=false): deschiderea meniului nu mai recalculează toată pagina.
            <DropdownMenu.Root key={g.key} modal={false}>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className={'app-tab' + (active ? ' active' : '')}
                  data-nav-group={g.key}
                  data-nav-items={g.items.map((i) => i.label).join('|')}
                >
                  {g.icon && <g.icon size={15} className="app-tab-icon" />}
                  <span>{g.label}</span>
                  {hot > 0 && <small className="app-count hot">{hot}</small>}
                  <ChevronDownIcon size={14} />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className={'app-menu' + (g.items.some((i) => NAV_SUBS[i.id]) ? ' app-mega' : '')}
                  align="start"
                  sideOffset={2}
                  collisionPadding={8}
                  onCloseAutoFocus={(e) => e.preventDefault()}
                >
                  {g.items.map((i, k) => (
                    <div key={i.id} className="app-menu-block">
                      {i.section && i.section !== g.items[k - 1]?.section && (
                        <DropdownMenu.Label className="app-menu-section">{i.section}</DropdownMenu.Label>
                      )}
                      <DropdownMenu.Item
                        className={'app-menu-item' + (i.id === page ? ' active' : '')}
                        data-sidebar="menu-button"
                        data-active={i.id === page}
                        onSelect={() => go(i.id)}
                      >
                        <i.icon size={15} />
                        <span>{i.label}</span>
                        <Count b={badge(i.id)} />
                      </DropdownMenu.Item>
                      {NAV_SUBS[i.id]?.items.map(([k, label]) => (
                        <DropdownMenu.Item
                          key={k}
                          className={'app-menu-item app-menu-sub' + (subActive(i.id, k) ? ' active' : '')}
                          data-nav-sub={i.id + ':' + k}
                          onSelect={() => go(i.id, { [NAV_SUBS[i.id].key]: k })}
                        >
                          <span>{label}</span>
                        </DropdownMenu.Item>
                      ))}
                    </div>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          );
        })}
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="app-drawer" data-sidebar="sidebar" data-mobile="true">
          <SheetTitle className="sr-only">Meniu</SheetTitle>
          <SheetDescription className="sr-only">Paginile platformei</SheetDescription>
          <div className="app-drawer-head">
            <img className="app-logo" src="logo-electric.svg" alt="ELECTRIC" />
            <span className="app-name">
              {appName}
              <small className="app-ver">v{appVersion}</small>
            </span>
          </div>
          <div className="app-drawer-body">
            {groups.map((g) => (
              <div key={g.key} className="app-drawer-group">
                {(groups.length > 1 || !g.flat) && <p>{g.label}</p>}
                {g.items.map((i, k) => (
                  <React.Fragment key={i.id}>
                    {i.section && i.section !== g.items[k - 1]?.section && (
                      <small className="app-drawer-section">{i.section}</small>
                    )}
                    <button
                      type="button"
                      className={'app-drawer-item' + (i.id === page ? ' active' : '')}
                      data-sidebar="menu-button"
                      data-active={i.id === page}
                      onClick={() => go(i.id)}
                    >
                      <i.icon size={17} />
                      <span>{i.label}</span>
                      <Count b={badge(i.id)} />
                    </button>
                    {NAV_SUBS[i.id] && (
                      <div className="app-drawer-subs">
                        {NAV_SUBS[i.id].items.map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            className={'app-drawer-sub' + (subActive(i.id, k) ? ' active' : '')}
                            data-nav-sub={i.id + ':' + k}
                            onClick={() => go(i.id, { [NAV_SUBS[i.id].key]: k })}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
          <div className="app-drawer-user">
            <span className="app-avatar">{initials}</span>
            <span className="app-user-text">
              <b>{user.name}</b>
              <small>{user.role}</small>
            </span>
            <button type="button" className="app-logout" aria-label="Deconectare" onClick={onLogout}>
              <LogOutIcon size={17} />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

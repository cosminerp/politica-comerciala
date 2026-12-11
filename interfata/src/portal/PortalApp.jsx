import * as React from 'react';
import { portalApi } from './api';
import {
  BoxIcon,
  CheckIcon,
  FileIcon,
  GridIcon,
  HomeIcon,
  ListIcon,
  LogoutIcon,
  MailIcon,
  PhoneIcon,
  ShieldIcon,
  ChartIcon,
  UserIcon,
} from './icons';
import { AccountPage, CatalogPage, HomePage, ListPage, OffersPage, ProductsPage } from './pages';
import { CompanyForm } from './company';
import { CompanyDocsPage } from './client-docs';

// Portalul clienților ELECTRIC: rute în adresa paginii (#/...), cont activat prin link primit pe e-mail.

var NAV = [
  { path: '/', label: 'Acasă', icon: HomeIcon },
  { path: '/produse', label: 'Produsele mele', icon: BoxIcon },
  { path: '/catalog', label: 'Catalog', icon: GridIcon },
  { path: '/lista', label: 'Lista mea', icon: ListIcon },
  { path: '/oferte', label: 'Oferte', icon: FileIcon },
  // 2.24.0: „Documente”: contracte, documentele firmei și documentația tehnică (subcapitol)
  { path: '/documente', label: 'Documente', icon: ShieldIcon },
];

function readHash() {
  let h = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  let m = h.match(/^(activare|resetare)=([a-f0-9]{64})$/);
  if (m) return { path: '/' + m[1], token: m[2] };
  return { path: h.startsWith('/') ? h.split('?')[0] : '/' };
}

export function go(path) {
  window.location.hash = path;
  window.scrollTo({ top: 0 });
}

function useHash() {
  let [r, setR] = React.useState(readHash);
  React.useEffect(() => {
    let f = () => setR(readHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return r;
}

/** Lista clientului (calculatorul): rămâne în browser între vizite. */
function useList(owner) {
  let key = 'electric-portal-list:' + (owner || ''),
    [list, setList] = React.useState({ lines: [], delivery: 'exw' });
  React.useEffect(() => {
    if (!owner) return;
    try {
      let v = JSON.parse(localStorage.getItem(key) || 'null');
      v &&
        Array.isArray(v.lines) &&
        setList({ lines: v.lines.slice(0, 200), delivery: v.delivery === 'truck' ? 'truck' : 'exw' });
    } catch {}
  }, [owner]);
  let save = React.useCallback(
    (fn) =>
      setList((old) => {
        let next = typeof fn === 'function' ? fn(old) : fn;
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [key],
  );
  return [list, save];
}

export function Logo({ light = false }) {
  return (
    <span className={'p-logo' + (light ? ' light' : '')}>
      <img src="../logo-electric.svg" alt="ELECTRIC" />
    </span>
  );
}

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={'p-toast ' + (toast.kind || '')} role="status">
      {toast.kind !== 'error' && <CheckIcon size={16} />}
      {toast.text}
    </div>
  );
}

export function PortalApp() {
  let route = useHash(),
    [me, setMe] = React.useState(undefined),
    [toast, setToast] = React.useState(null),
    [list, setList] = useList(me?.client?.email),
    [activated, setActivated] = React.useState(false),
    timer = React.useRef(0),
    notify = React.useCallback((text, kind = 'ok') => {
      clearTimeout(timer.current);
      setToast({ text, kind });
      timer.current = setTimeout(() => setToast(null), 3600);
    }, []),
    load = React.useCallback(async () => {
      try {
        let s = await portalApi('session');
        setMe(s.in ? await portalApi('me') : null);
      } catch (e) {
        setMe(null);
        e.status !== 401 && notify(e.message, 'error');
      }
    }, [notify]);
  React.useEffect(() => {
    route.token || load();
  }, []);
  React.useEffect(() => {
    document.title = me?.client ? 'ELECTRIC · ' + me.client.name : 'ELECTRIC · Portalul clienților';
  }, [me]);

  if (route.token)
    return (
      <>
        <ActivateScreen
          token={route.token}
          reset={route.path === '/resetare'}
          onDone={async (kind) => {
            go('/');
            setActivated(kind === 'activate');
            await load();
          }}
        />
        <Toast toast={toast} />
      </>
    );
  if (me === undefined)
    return (
      <div className="p-loading">
        <Logo />
        <span className="p-spinner" />
      </div>
    );
  if (!me)
    return (
      <>
        <LoginScreen onIn={load} />
        <Toast toast={toast} />
      </>
    );
  async function logout() {
    try {
      await portalApi('logout', {});
    } catch {}
    setMe(null);
    go('/');
  }
  // Datele firmei (sediul social, adresa de descărcare) se confirmă înainte de prima folosire a portalului.
  if (!me.profile.confirmedAt)
    return (
      <>
        <CompanyGate
          me={me}
          step={activated}
          onLogout={logout}
          onSaved={async () => {
            await load();
            notify('Mulțumim! Datele firmei au fost confirmate.');
          }}
        />
        <Toast toast={toast} />
      </>
    );

  let add = (item, opts = {}) => {
      let key = item.ref + (opts.variant ? '#' + opts.variant : '');
      setList((l) =>
        l.lines.some((x) => x.key === key)
          ? l
          : {
              ...l,
              lines: [
                ...l.lines,
                {
                  key,
                  ref: item.ref,
                  name: item.name,
                  spec: item.spec,
                  familyName: item.familyName,
                  unit: opts.unit || item.unit,
                  quantity: opts.quantity || item.quantity || 1000,
                  packaging: opts.packaging || null,
                },
              ],
            },
      );
      notify('„' + item.name + '” a fost adăugat în lista dumneavoastră.');
    },
    inList = (ref) => list.lines.some((x) => x.ref === ref),
    props = { me, list, setList, add, inList, notify, reload: load },
    page =
      route.path === '/produse' ? (
        <ProductsPage {...props} />
      ) : route.path === '/catalog' ? (
        <CatalogPage {...props} />
      ) : route.path === '/lista' ? (
        <ListPage {...props} />
      ) : route.path === '/oferte' ? (
        <OffersPage {...props} />
      ) : route.path === '/documente' || route.path === '/documentatie' ? (
        <CompanyDocsPage key={route.path} {...props} />
      ) : route.path === '/cont' ? (
        <AccountPage {...props} />
      ) : (
        <HomePage {...props} />
      );
  return (
    <div className="p-app">
      <header className="p-header">
        <div className="p-header-in">
          <a href="#/" className="p-brand" aria-label="Acasă">
            <Logo />
            <span className="p-brand-tag">Portalul clienților</span>
          </a>
          <div className="p-account">
            <a href="#/cont" className="p-company" aria-current={route.path === '/cont' ? 'page' : undefined}>
              <span className="p-avatar">{me.client.name.slice(0, 1)}</span>
              <span>
                <b>{me.client.name}</b>
                <small>{me.client.email}</small>
              </span>
            </a>
            <button className="p-icon-btn" onClick={logout} aria-label="Ieșire" title="Ieșire">
              <LogoutIcon />
            </button>
          </div>
        </div>
        {/* 2.21.0 · Meniul pe file, pe un rând al lui, cu pictograme (ca în platforma Injecție). */}
        <nav className="p-nav" aria-label="Meniu">
          {NAV.map((n) => {
            let Icon = n.icon;
            return (
              <a
                key={n.path}
                href={'#' + n.path}
                aria-current={
                  route.path === n.path || (n.path === '/documente' && route.path === '/documentatie')
                    ? 'page'
                    : undefined
                }
              >
                <Icon size={15} className="p-nav-icon" />
                {n.label}
                {n.path === '/lista' && list.lines.length > 0 && (
                  <b className="p-badge">{list.lines.length}</b>
                )}
              </a>
            );
          })}
        </nav>
      </header>
      <main className="p-main">{page}</main>
      <footer className="p-footer">
        <div>
          <Logo />
          <p>Ambalaje fabricate în România din 1990 · Focșani, B-dul București nr. 16A</p>
        </div>
        <div className="p-footer-contact">
          <a href={'tel:' + me.company.phone.replace(/\s/g, '')}>
            <PhoneIcon size={15} /> {me.company.phone}
          </a>
          <a href={'mailto:' + me.company.email}>
            <MailIcon size={15} /> {me.company.email}
          </a>
        </div>
      </footer>
      <nav className="p-tabbar" aria-label="Meniu">
        {NAV.map((n) => {
          let Icon = n.icon;
          return (
            <a
              key={n.path}
              href={'#' + n.path}
              aria-current={
                route.path === n.path || (n.path === '/documente' && route.path === '/documentatie')
                  ? 'page'
                  : undefined
              }
            >
              <Icon size={20} />
              <span>{n.tab || n.label.replace('Produsele mele', 'Produse')}</span>
              {n.path === '/lista' && list.lines.length > 0 && <b className="p-badge">{list.lines.length}</b>}
            </a>
          );
        })}
      </nav>
      <Toast toast={toast} />
    </div>
  );
}

function CompanyGate({ me, step, onLogout, onSaved }) {
  return (
    <div className="p-onboard">
      <header className="p-onboard-head">
        <Logo />
        <button className="p-link" onClick={onLogout}>
          Ieșire
        </button>
      </header>
      <main className="p-onboard-main">
        <section className="p-card p-onboard-card">
          <span className="p-eyebrow">{step ? 'Pasul 2 din 2 · Datele firmei' : 'Datele firmei'}</span>
          <h1>Confirmați datele firmei</h1>
          <p className="p-muted">
            Le folosim pe oferte și la livrare. Durează un minut, iar ulterior le puteți actualiza oricând din
            „Contul meu”.
          </p>
          <CompanyForm me={me} onSaved={onSaved} submitLabel="Confirmă și intră în portal" />
        </section>
      </main>
    </div>
  );
}

function AuthLayout({ children }) {
  return (
    <div className="p-auth">
      <section className="p-auth-brand">
        <div className="p-auth-logo">
          <Logo />
        </div>
        <div className="p-auth-copy">
          <span className="p-eyebrow">Portalul clienților</span>
          <h1>Prețurile dumneavoastră ELECTRIC, mereu la zi.</h1>
          <ul>
            <li>
              <BoxIcon size={20} />
              <span>
                <b>Produsele ofertate companiei</b>, cu prețurile actualizate după politica comercială în
                vigoare.
              </span>
            </li>
            <li>
              <ChartIcon size={20} />
              <span>
                <b>Evoluția prețurilor</b> de la o ofertă la alta, pentru fiecare produs.
              </span>
            </li>
            <li>
              <ListIcon size={20} />
              <span>
                <b>Calculatorul de prețuri</b>: alte cantități, alte produse, cerere de ofertă trimisă direct
                consultantului.
              </span>
            </li>
          </ul>
        </div>
        <small className="p-auth-foot">ELECTRIC SRL · Ambalaje fabricate în România din 1990</small>
      </section>
      <section className="p-auth-form">{children}</section>
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <label className="p-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

function LoginScreen({ onIn }) {
  let [mode, setMode] = React.useState('login'),
    [email, setEmail] = React.useState(''),
    [password, setPassword] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    [sent, setSent] = React.useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await portalApi('login', { email, password });
        await onIn();
      } else {
        await portalApi('forgot', { email });
        setSent(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout>
      <form className="p-auth-card" onSubmit={submit}>
        {mode === 'login' ? (
          <>
            <h2>Autentificare</h2>
            <p className="p-muted">Folosiți adresa de e-mail la care ați primit invitația.</p>
            <Field label="Adresa de e-mail">
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Parola">
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {error && <p className="p-error">{error}</p>}
            <button className="p-btn primary wide" disabled={busy}>
              {busy ? 'Se verifică…' : 'Intră în cont'}
            </button>
            <button
              type="button"
              className="p-link"
              onClick={() => (setMode('forgot'), setError(''), setSent(false))}
            >
              Am uitat parola
            </button>
          </>
        ) : sent ? (
          <>
            <h2>Verificați e-mailul</h2>
            <p className="p-muted">
              Dacă adresa <b>{email}</b> are cont în portal, v-am trimis un link pentru a alege o parolă nouă.
              Linkul este valabil 2 ore.
            </p>
            <button type="button" className="p-btn wide" onClick={() => setMode('login')}>
              Înapoi la autentificare
            </button>
          </>
        ) : (
          <>
            <h2>Parolă nouă</h2>
            <p className="p-muted">
              Introduceți adresa contului. Vă trimitem un link pentru a alege o parolă nouă.
            </p>
            <Field label="Adresa de e-mail">
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            {error && <p className="p-error">{error}</p>}
            <button className="p-btn primary wide" disabled={busy}>
              {busy ? 'Se trimite…' : 'Trimite linkul'}
            </button>
            <button type="button" className="p-link" onClick={() => (setMode('login'), setError(''))}>
              Înapoi la autentificare
            </button>
          </>
        )}
        <p className="p-secure">
          <ShieldIcon size={15} /> Conexiune securizată. Datele sunt vizibile doar companiei dumneavoastră.
        </p>
      </form>
    </AuthLayout>
  );
}

function ActivateScreen({ token, reset, onDone }) {
  let [info, setInfo] = React.useState(null),
    [error, setError] = React.useState(''),
    [p1, setP1] = React.useState(''),
    [p2, setP2] = React.useState(''),
    [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    portalApi('token', { token })
      .then(setInfo)
      .catch((e) => setError(e.message));
  }, [token]);
  let strong = p1.length >= 10,
    same = p1 && p1 === p2;
  async function submit(e) {
    e.preventDefault();
    if (!strong || !same) return;
    setBusy(true);
    setError('');
    try {
      await portalApi('activate', { token, password: p1 });
      // Linkul nu mai rămâne în adresa paginii după folosire.
      history.replaceState(null, '', window.location.pathname);
      await onDone(info.kind === 'reset' || reset ? 'reset' : 'activate');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout>
      <form className="p-auth-card" onSubmit={submit}>
        {!info && !error && <span className="p-spinner" />}
        {!info && error && (
          <>
            <h2>Link expirat</h2>
            <p className="p-error">{error}</p>
            <a className="p-btn wide" href="#/">
              Mergi la autentificare
            </a>
          </>
        )}
        {info && (
          <>
            <span className="p-eyebrow">
              {info.company}
              {info.kind !== 'reset' && !reset && ' · Pasul 1 din 2'}
            </span>
            <h2>{info.kind === 'reset' || reset ? 'Alegeți o parolă nouă' : 'Bun venit! Activați contul'}</h2>
            <p className="p-muted">
              Contul: <b>{info.email}</b>. Alegeți o parolă de cel puțin 10 caractere; o veți folosi la
              fiecare autentificare.
              {info.kind !== 'reset' &&
                !reset &&
                ' Apoi confirmați datele firmei: sediul social și adresa de descărcare.'}
            </p>
            <Field label="Parola nouă" hint={p1 && !strong ? 'Cel puțin 10 caractere.' : undefined}>
              <input
                type="password"
                autoComplete="new-password"
                required
                value={p1}
                onChange={(e) => setP1(e.target.value)}
              />
            </Field>
            <Field label="Repetați parola" hint={p2 && !same ? 'Parolele nu coincid.' : undefined}>
              <input
                type="password"
                autoComplete="new-password"
                required
                value={p2}
                onChange={(e) => setP2(e.target.value)}
              />
            </Field>
            <div className="p-strength" data-level={!p1 ? 0 : p1.length < 10 ? 1 : p1.length < 14 ? 2 : 3}>
              <i />
              <i />
              <i />
            </div>
            {error && <p className="p-error">{error}</p>}
            <button className="p-btn primary wide" disabled={busy || !strong || !same}>
              {busy ? 'Se salvează…' : info.kind === 'reset' ? 'Salvează parola' : 'Activează contul'}
            </button>
          </>
        )}
        <p className="p-secure">
          <ShieldIcon size={15} /> Parola este păstrată criptat. Echipa ELECTRIC nu o poate vedea.
        </p>
      </form>
    </AuthLayout>
  );
}

export { UserIcon };

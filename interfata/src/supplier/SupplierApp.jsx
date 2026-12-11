import * as React from 'react';
import { supplierApi } from './api';
import {
  CheckIcon,
  ChartIcon,
  FileIcon,
  HomeIcon,
  LogoutIcon,
  MailIcon,
  PhoneIcon,
  ShieldIcon,
  TruckIcon,
  UserIcon,
} from '../portal/icons';
import { OrderView } from './OrderView';
import { AccountPage, HomePage, OrdersPage, PricesPage } from './pages';

// Portalul furnizorilor ELECTRIC: comenzile primite, confirmarea lor, documente, prețuri și contacte.
// Linkul din e-mail (#comanda=<cod>) deschide direct comanda, fără cont.

var NAV = [
  { path: '/', label: 'Acasă', icon: HomeIcon },
  { path: '/comenzi', label: 'Comenzi', icon: FileIcon },
  { path: '/preturi', label: 'Prețuri', icon: ChartIcon },
  { path: '/cont', label: 'Contul meu', icon: UserIcon },
];

function readHash() {
  let h = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  let m = h.match(/^(activare|resetare|comanda)=([a-f0-9]{64})$/);
  if (m) return { path: '/' + m[1], token: m[2], query: {} };
  let [path, qs] = (h.startsWith('/') ? h : '/').split('?');
  return { path, query: Object.fromEntries(new URLSearchParams(qs || '')) };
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

export function Logo() {
  return (
    <span className="p-logo">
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

function Loading() {
  return (
    <div className="p-loading">
      <Logo />
      <span className="p-spinner" />
    </div>
  );
}

export function SupplierApp() {
  let route = useHash(),
    [me, setMe] = React.useState(undefined),
    [toast, setToast] = React.useState(null),
    timer = React.useRef(0),
    notify = React.useCallback((text, kind = 'ok') => {
      clearTimeout(timer.current);
      setToast({ text, kind });
      timer.current = setTimeout(() => setToast(null), 4200);
    }, []),
    load = React.useCallback(async () => {
      try {
        let s = await supplierApi('session');
        setMe(s.in ? await supplierApi('me') : null);
      } catch (e) {
        setMe(null);
        e.status !== 401 && notify(e.message, 'error');
      }
    }, [notify]);
  React.useEffect(() => {
    route.token || load();
  }, []);
  React.useEffect(() => {
    document.title = me?.supplier ? 'ELECTRIC · ' + me.supplier.name : 'ELECTRIC · Portalul furnizorilor';
  }, [me]);

  if (route.path === '/comanda')
    return (
      <>
        <LinkScreen token={route.token} notify={notify} />
        <Toast toast={toast} />
      </>
    );
  if (route.token)
    return (
      <>
        <ActivateScreen
          token={route.token}
          reset={route.path === '/resetare'}
          onDone={async () => {
            go('/');
            await load();
          }}
        />
        <Toast toast={toast} />
      </>
    );
  if (me === undefined) return <Loading />;
  if (!me)
    return (
      <>
        <LoginScreen onIn={load} />
        <Toast toast={toast} />
      </>
    );
  async function logout() {
    try {
      await supplierApi('logout', {});
    } catch {}
    setMe(null);
    go('/');
  }
  let props = { me, reload: load, notify },
    detail = route.path.match(/^\/comenzi\/([A-Za-z0-9-]{1,64})$/),
    section = detail ? '/comenzi' : route.path,
    page = detail ? (
      <PortalOrder key={detail[1]} id={detail[1]} notify={notify} reload={load} />
    ) : route.path === '/comenzi' ? (
      <OrdersPage {...props} query={route.query} />
    ) : route.path === '/preturi' ? (
      <PricesPage {...props} />
    ) : route.path === '/cont' ? (
      <AccountPage {...props} onLogout={logout} />
    ) : (
      <HomePage {...props} />
    ),
    pending = me.orders.filter((o) => o.status === 'trimisa').length;
  return (
    <div className="p-app s-app">
      <header className="p-header">
        <div className="p-header-in">
          <a href="#/" className="p-brand" aria-label="Acasă">
            <Logo />
            <span className="p-brand-tag">Portalul furnizorilor</span>
          </a>
          <div className="p-account">
            <a href="#/cont" className="p-company" aria-current={section === '/cont' ? 'page' : undefined}>
              <span className="p-avatar">{me.supplier.name.slice(0, 1)}</span>
              <span>
                <b>{me.supplier.name}</b>
                <small>{me.account.email}</small>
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
              <a key={n.path} href={'#' + n.path} aria-current={section === n.path ? 'page' : undefined}>
                <Icon size={15} className="p-nav-icon" />
                {n.label}
                {n.path === '/comenzi' && pending > 0 && <b className="p-badge">{pending}</b>}
              </a>
            );
          })}
        </nav>
      </header>
      <main className="p-main">{page}</main>
      <footer className="p-footer">
        <div>
          <Logo />
          <p>
            {me.company.name} · Departamentul de achiziții · {me.company.address}
          </p>
        </div>
        <div className="p-footer-contact">
          <a href={'tel:' + (me.company.phone || '').replace(/\s/g, '')}>
            <PhoneIcon size={15} /> {me.company.phone}
          </a>
          <a href={'mailto:' + me.company.email}>
            <MailIcon size={15} /> {me.company.email}
          </a>
        </div>
      </footer>
      <nav className="p-tabbar s-tabbar" aria-label="Meniu">
        {NAV.map((n) => {
          let Icon = n.icon;
          return (
            <a key={n.path} href={'#' + n.path} aria-current={section === n.path ? 'page' : undefined}>
              <Icon size={20} />
              <span>{n.label}</span>
              {n.path === '/comenzi' && pending > 0 && <b className="p-badge">{pending}</b>}
            </a>
          );
        })}
      </nav>
      <Toast toast={toast} />
    </div>
  );
}

function PortalOrder({ id, notify, reload }) {
  let [data, setData] = React.useState(null),
    [error, setError] = React.useState(''),
    get = React.useCallback(async () => {
      try {
        setData(await supplierApi('order/' + id));
      } catch (e) {
        setError(e.message);
      }
    }, [id]);
  React.useEffect(() => {
    get();
  }, [get]);
  if (error)
    return (
      <div className="p-wrap narrow">
        <p className="p-error">{error}</p>
        <a className="p-btn" href="#/comenzi">
          Înapoi la comenzi
        </a>
      </div>
    );
  if (!data) return <Loading />;
  return (
    <>
      <div className="p-wrap narrow s-back">
        <a className="p-more" href="#/comenzi">
          ← Toate comenzile
        </a>
      </div>
      <OrderView
        data={data}
        mode="portal"
        notify={notify}
        onChanged={async () => {
          await get();
          reload();
        }}
      />
    </>
  );
}

/** Comanda deschisă din linkul primit pe e-mail (fără cont). */
function LinkScreen({ token, notify }) {
  let [data, setData] = React.useState(null),
    [error, setError] = React.useState('');
  React.useEffect(() => {
    supplierApi('link/' + token)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [token]);
  React.useEffect(() => {
    data && (document.title = 'Comanda ' + data.order.number + ' · ELECTRIC');
  }, [data]);
  return (
    <div className="p-app s-app s-link">
      <header className="p-header">
        <div className="p-header-in">
          <span className="p-brand">
            <Logo />
            <span className="p-brand-tag">Comandă de achiziție</span>
          </span>
          <div className="p-account">
            <a className="p-btn small" href="#/">
              Intră în portal
            </a>
          </div>
        </div>
      </header>
      <main className="p-main">
        {error ? (
          <div className="p-wrap narrow">
            <div className="p-empty">
              <span className="p-empty-icon">
                <FileIcon size={26} />
              </span>
              <h3>Linkul nu este valabil</h3>
              <p>{error}</p>
            </div>
          </div>
        ) : !data ? (
          <Loading />
        ) : (
          <OrderView
            data={data}
            mode="link"
            token={token}
            notify={notify}
            onChanged={async (next) => setData(next || (await supplierApi('link/' + token)))}
          />
        )}
      </main>
      <footer className="p-footer">
        <div>
          <Logo />
          <p>{data?.company ? data.company.name + ' · ' + data.company.address : 'ELECTRIC SRL · Focșani'}</p>
        </div>
        {data?.company && (
          <div className="p-footer-contact">
            <a href={'tel:' + (data.company.phone || '').replace(/\s/g, '')}>
              <PhoneIcon size={15} /> {data.company.phone}
            </a>
            <a href={'mailto:' + data.company.email}>
              <MailIcon size={15} /> {data.company.email}
            </a>
          </div>
        )}
      </footer>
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
          <span className="p-eyebrow">Portalul furnizorilor</span>
          <h1>Comenzile ELECTRIC, confirmate în câteva minute.</h1>
          <ul>
            <li>
              <FileIcon size={20} />
              <span>
                <b>Comenzile primite</b>, cu documentul în PDF, termenele și adresa de livrare.
              </span>
            </li>
            <li>
              <CheckIcon size={20} />
              <span>
                <b>Confirmare online</b>: cantități, prețuri și date de livrare, cu mesaje către achiziții.
              </span>
            </li>
            <li>
              <TruckIcon size={20} />
              <span>
                <b>Documente și prețuri</b>: certificate, avize, propuneri de preț și persoanele de contact.
              </span>
            </li>
          </ul>
        </div>
        <small className="p-auth-foot">ELECTRIC SRL · Departamentul de achiziții</small>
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
        await supplierApi('login', { email, password });
        await onIn();
      } else {
        await supplierApi('forgot', { email });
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
          <ShieldIcon size={15} /> Conexiune securizată. Vedeți doar comenzile companiei dumneavoastră.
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
    supplierApi('token', { token })
      .then(setInfo)
      .catch((e) => setError(e.message));
  }, [token]);
  let strong = p1.length >= 10,
    same = p1 && p1 === p2,
    isReset = info?.kind === 'reset' || reset;
  async function submit(e) {
    e.preventDefault();
    if (!strong || !same) return;
    setBusy(true);
    setError('');
    try {
      await supplierApi('activate', { token, password: p1 });
      history.replaceState(null, '', window.location.pathname);
      await onDone();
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
            <span className="p-eyebrow">{info.supplier}</span>
            <h2>{isReset ? 'Alegeți o parolă nouă' : 'Bun venit! Activați contul'}</h2>
            <p className="p-muted">
              Contul: <b>{info.email}</b>. Alegeți o parolă de cel puțin 10 caractere.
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
              {busy ? 'Se salvează…' : isReset ? 'Salvează parola' : 'Activează contul'}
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

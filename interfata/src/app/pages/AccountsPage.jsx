import * as React from 'react';
import { toast } from 'sonner';
import './accounts.css';
import {
  ArrowUpRightIcon,
  ChevronRightIcon,
  ContactIcon,
  CopyIcon,
  PlusIcon,
  SearchIcon,
  TruckIcon,
  UsersIcon,
} from '../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/button-dialog';
import { CheckboxField, Field, Input, foldSearchText } from '../components/ui/form-controls';
import { apiRequest } from '../lib/format';
import { ProcurementRoleDialog, achRoleSummary } from './procurement/RoleDialog';
import { DocsRoleDialog, docsRoleSummary } from './docs/RoleDialog';

// 2.21.0 · Conturi și acces (doar administratorul): toate conturile într-un singur loc — colegii (rol, ofertare,
// negociere sub politică, Achiziții, Documentație), clienții din portalul clienților și furnizorii din portalul
// furnizorilor — cu starea, ultima intrare și accesul fiecăruia. Accesul se dă și se retrage de aici.

var KINDS = [
  ['all', 'Toate conturile'],
  ['colleague', 'Colegi'],
  ['client', 'Clienți'],
  ['supplier', 'Furnizori'],
];
var STATES = [
  ['all', 'Orice stare'],
  ['active', 'Active'],
  ['invited', 'Invitate'],
  ['off', 'Oprite'],
  ['online', 'Conectate acum'],
];
var KIND_LABEL = { colleague: 'Coleg', client: 'Client', supplier: 'Furnizor' };
var KIND_ICON = { colleague: UsersIcon, client: ContactIcon, supplier: TruckIcon };

var when = (iso) =>
  iso
    ? new Date(iso).toLocaleString('ro-RO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
var day = (iso) => (iso ? new Date(iso).toLocaleDateString('ro-RO') : '—');

/** Insignele de acces ale unui coleg (ce poate face în platformă). */
function colleagueAccess(c, team) {
  let out = [];
  if (c.role === 'admin') return [{ t: 'Acces complet', tone: 'brand' }];
  out.push(c.canOffer ? { t: 'Ofertare', tone: 'green' } : { t: 'Fără ofertare', tone: '' });
  c.negotiator && out.push({ t: 'Negociere sub politică', tone: 'amber' });
  c.procurement &&
    out.push({
      t: 'Achiziții · ' + (team.procurementRoles?.[c.procurement] || c.procurement),
      tone: 'blue',
    });
  c.docs && out.push({ t: 'Documente · ' + (team.docsRoles?.[c.docs] || c.docs), tone: 'blue' });
  c.procurementOnly && out.push({ t: 'doar Achiziții', tone: 'red' });
  c.docsOnly && out.push({ t: 'doar Documente', tone: 'red' });
  return out;
}

function rowsOf(d) {
  if (!d) return [];
  return [
    ...d.colleagues.map((c) => ({
      type: 'colleague',
      key: 'u:' + c.id,
      name: c.name,
      sub: c.username + (c.offers ? ' · ' + c.offers + (c.offers === 1 ? ' ofertă' : ' oferte') : ''),
      role: c.role === 'admin' ? 'Administrator' : 'Agent',
      state: c.active ? 'active' : 'off',
      stateText: c.active ? 'Activ' : 'Dezactivat',
      online: c.online,
      last: c.lastLoginAt,
      access: colleagueAccess(c, d.team),
      raw: c,
    })),
    ...d.clients.map((c) => ({
      type: 'client',
      key: 'c:' + c.clientId,
      name: c.client,
      sub: c.email + (c.contactName ? ' · ' + c.contactName : ''),
      role: 'Portalul clienților',
      state: c.status === 'disabled' ? 'off' : c.status === 'invited' ? 'invited' : 'active',
      stateText:
        c.status === 'disabled'
          ? 'Oprit'
          : c.status === 'invited'
            ? c.invitePending
              ? 'Invitat'
              : 'Invitație expirată'
            : 'Activ',
      online: c.online,
      last: c.lastLoginAt,
      access: [
        { t: 'Prețuri, oferte, cereri', tone: c.status === 'disabled' ? '' : 'green' },
        c.requests > 0 && {
          t: c.requests + (c.requests === 1 ? ' cerere nouă' : ' cereri noi'),
          tone: 'amber',
        },
        !c.clientActive && { t: 'Client inactiv', tone: 'red' },
      ].filter(Boolean),
      raw: c,
    })),
    ...d.suppliers.map((s) => ({
      type: 'supplier',
      key: 's:' + s.id,
      name: s.supplier,
      sub: (s.name && s.name !== s.email ? s.name + ' · ' : '') + s.email,
      role: 'Portalul furnizorilor',
      state: !s.active ? 'off' : s.hasPassword ? 'active' : 'invited',
      stateText: !s.active ? 'Oprit' : s.hasPassword ? 'Activ' : s.invitePending ? 'Invitat' : 'Fără parolă',
      online: s.online,
      last: s.lastLoginAt,
      access: [
        { t: 'Comenzi, confirmări, prețuri', tone: s.active ? 'green' : '' },
        !s.supplierActive && { t: 'Furnizor inactiv', tone: 'red' },
      ].filter(Boolean),
      raw: s,
    })),
  ];
}

export function AccountsPage({ go, userId, onSelfChange }) {
  let [d, setD] = React.useState(null),
    [kind, setKind] = React.useState('all'),
    [state, setState] = React.useState('all'),
    [q, setQ] = React.useState(''),
    [openKey, setOpenKey] = React.useState(null),
    [achUser, setAchUser] = React.useState(null),
    [docsUser, setDocsUser] = React.useState(null),
    [newUser, setNewUser] = React.useState(false),
    [newSupplier, setNewSupplier] = React.useState(null),
    // Linkul de activare, când invitația nu a putut pleca pe e-mail (se arată în fișa contului).
    [pendingLink, setPendingLink] = React.useState(null),
    [allSup, setAllSup] = React.useState(false),
    [busy, setBusy] = React.useState(false),
    load = React.useCallback(
      () =>
        apiRequest('accounts')
          .then(setD)
          .catch((e) => toast.error(e.message)),
      [],
    );
  React.useEffect(() => {
    load();
  }, [load]);
  async function run(fn, done) {
    setBusy(true);
    try {
      let r = await fn();
      done && toast.success(typeof done === 'function' ? done(r) : done);
      await load();
      return r;
    } catch (e) {
      toast.error(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  let all = React.useMemo(() => rowsOf(d), [d]),
    count = (k, s = 'all') =>
      all.filter(
        (r) => (k === 'all' || r.type === k) && (s === 'all' || (s === 'online' ? r.online : r.state === s)),
      ).length,
    needle = foldSearchText(q.trim()),
    rows = all.filter(
      (r) =>
        (kind === 'all' || r.type === kind) &&
        (state === 'all' || (state === 'online' ? r.online : r.state === state)) &&
        (!needle ||
          foldSearchText(
            r.name + ' ' + r.sub + ' ' + r.role + ' ' + r.access.map((a) => a.t).join(' '),
          ).includes(needle)),
    ),
    open = all.find((r) => r.key === openKey) || null;
  if (!d) return <p className="acc-loading muted">Se încarcă conturile…</p>;
  let col = d.colleagues,
    activeCol = col.filter((c) => c.active),
    kpis = [
      {
        n: activeCol.length,
        label: 'Colegi activi',
        sub:
          activeCol.filter((c) => c.canOffer).length +
          ' ofertează · ' +
          activeCol.filter((c) => c.negotiator).length +
          ' negociază sub politică',
        go: () => (setKind('colleague'), setState('all')),
      },
      {
        n: d.clients.filter((c) => c.status === 'active').length,
        label: 'Clienți în portal',
        sub:
          d.clients.filter((c) => c.status === 'invited').length +
          ' invitați · ' +
          d.clients.filter((c) => c.status === 'disabled').length +
          ' opriți',
        go: () => (setKind('client'), setState('all')),
      },
      {
        n: d.suppliers.filter((s) => s.active && s.hasPassword).length,
        label: 'Furnizori în portal',
        sub:
          d.suppliers.filter((s) => s.active && !s.hasPassword).length +
          ' invitați · ' +
          d.suppliers.filter((s) => !s.active).length +
          ' opriți',
        go: () => (setKind('supplier'), setState('all')),
      },
      {
        n: all.filter((r) => r.online).length,
        label: 'Conectați acum',
        sub: ['colleague', 'client', 'supplier']
          .map((k) => all.filter((r) => r.type === k && r.online).length + ' ' + KIND_LABEL[k].toLowerCase())
          .join(' · '),
        tone: 'blue',
        go: () => (setKind('all'), setState('online')),
      },
      {
        n: d.clientsWithout.length + d.suppliersWithout.length,
        label: 'Fără cont în portal',
        sub: d.clientsWithout.length + ' clienți · ' + d.suppliersWithout.length + ' furnizori',
        tone: d.clientsWithout.length + d.suppliersWithout.length ? 'amber' : '',
        go: () =>
          document.getElementById('acc-without')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      },
    ];
  return (
    <div className="acc-page" data-accounts>
      <div className="acc-kpis">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            className={'acc-kpi' + (k.tone ? ' acc-kpi-' + k.tone : '')}
            onClick={k.go}
          >
            <b>{k.n}</b>
            <span>{k.label}</span>
            <small>{k.sub}</small>
          </button>
        ))}
      </div>
      <div className="acc-toolbar">
        <div className="acc-chips" role="tablist" aria-label="Tipul contului">
          {KINDS.map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              className={'acc-chip' + (kind === k ? ' on' : '')}
              onClick={() => setKind(k)}
            >
              {label} <em>{count(k, state)}</em>
            </button>
          ))}
        </div>
        <div className="acc-chips" role="tablist" aria-label="Starea contului">
          {STATES.map(([s, label]) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={state === s}
              className={'acc-chip' + (state === s ? ' on' : '')}
              onClick={() => setState(s)}
            >
              {label} <em>{count(kind, s)}</em>
            </button>
          ))}
        </div>
        <div className="acc-tools">
          <label className="acc-search">
            <SearchIcon size={15} />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Caută nume, e-mail, acces…"
              aria-label="Caută în conturi"
            />
          </label>
          <Button onClick={() => setNewUser(true)}>
            <PlusIcon />
            Coleg nou
          </Button>
        </div>
      </div>
      <section className="panel acc-panel">
        <table className="acc-table" data-cards="off">
          <thead>
            <tr>
              <th>Cont</th>
              <th>Tip</th>
              <th>Acces</th>
              <th>Stare</th>
              <th>Ultima intrare</th>
              <th aria-label="Deschide" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              let Icon = KIND_ICON[r.type];
              return (
                <tr
                  key={r.key}
                  data-acc-row={r.key}
                  className={r.state === 'off' ? 'off' : undefined}
                  onClick={() => setOpenKey(r.key)}
                >
                  <td className="acc-who">
                    <span className={'acc-avatar ' + r.type}>
                      <Icon size={15} />
                    </span>
                    <span>
                      <b>{r.name}</b>
                      <small>{r.sub}</small>
                    </span>
                  </td>
                  <td data-label="Tip">
                    <span className="acc-kind">{KIND_LABEL[r.type]}</span>
                    <small>{r.role}</small>
                  </td>
                  <td data-label="Acces">
                    <span className="acc-badges">
                      {r.access.map((a) => (
                        <span key={a.t} className={'acc-badge' + (a.tone ? ' acc-t-' + a.tone : '')}>
                          {a.t}
                        </span>
                      ))}
                    </span>
                  </td>
                  <td data-label="Stare">
                    <span className={'acc-state ' + r.state}>{r.stateText}</span>
                    {r.online && <span className="acc-online">conectat acum</span>}
                  </td>
                  <td data-label="Ultima intrare" className="acc-when">
                    {when(r.last)}
                  </td>
                  <td className="acc-go">
                    <button
                      type="button"
                      className="acc-open"
                      aria-label={'Accesul: ' + r.name}
                      onClick={(e) => (e.stopPropagation(), setOpenKey(r.key))}
                    >
                      Acces <ChevronRightIcon size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr className="acc-empty">
                <td colSpan={6}>Niciun cont pentru filtrele alese.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
      <div className="acc-without" id="acc-without">
        {(kind === 'all' || kind === 'client') && (
          <section className="panel acc-panel">
            <div className="panel-title">
              <h2>
                Clienți fără cont în portal <span className="acc-n">{d.clientsWithout.length}</span>
              </h2>
            </div>
            {d.clientsWithout.length ? (
              <ul className="acc-list">
                {d.clientsWithout.map((c) => (
                  <li key={c.clientId} data-acc-client={c.clientId}>
                    <span>
                      <b>{c.client}</b>
                      <small>
                        {[c.city, c.email || 'fără e-mail'].filter(Boolean).join(' · ')}
                        {c.missing.length > 0 && (
                          <em className="acc-missing"> · lipsește: {c.missing.join(', ')}</em>
                        )}
                      </small>
                    </span>
                    <span className="acc-list-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => go?.('clients', { clientId: c.clientId, tab: 'prices' })}
                      >
                        Fișa clientului
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy || c.missing.length > 0}
                        title={c.missing.length ? 'Completează: ' + c.missing.join(', ') : undefined}
                        onClick={() =>
                          run(
                            () => apiRequest('portal-admin/invite', { clientId: c.clientId }),
                            (r) =>
                              r.sent
                                ? 'Invitația a fost trimisă la ' + c.email + '.'
                                : 'Contul a fost creat. Trimite clientului linkul de activare (din fișa contului).',
                          ).then(
                            (r) =>
                              r &&
                              !r.sent &&
                              (setPendingLink({ key: 'c:' + c.clientId, link: r.link }),
                              setOpenKey('c:' + c.clientId)),
                          )
                        }
                      >
                        Invită în portal
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="acc-none muted">Toți clienții au cont în portal.</p>
            )}
          </section>
        )}
        {(kind === 'all' || kind === 'supplier') && (
          <section className="panel acc-panel">
            <div className="panel-title">
              <h2>
                Furnizori fără cont în portal <span className="acc-n">{d.suppliersWithout.length}</span>
              </h2>
            </div>
            {d.suppliersWithout.length ? (
              <ul className="acc-list">
                {(allSup ? d.suppliersWithout : d.suppliersWithout.slice(0, 6)).map((s) => (
                  <li key={s.supplierId} data-acc-supplier={s.supplierId}>
                    <span>
                      <b>{s.supplier}</b>
                      <small>{s.email || 'fără e-mail în fișă'}</small>
                    </span>
                    <span className="acc-list-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => go?.('ach-suppliers', { id: s.supplierId })}
                      >
                        Fișa furnizorului
                      </Button>
                      <Button size="sm" disabled={busy} onClick={() => setNewSupplier(s)}>
                        Creează cont
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="acc-none muted">Toți furnizorii activi au cont în portal.</p>
            )}
            {d.suppliersWithout.length > 6 && (
              <button type="button" className="acc-more" onClick={() => setAllSup(!allSup)}>
                {allSup ? 'Arată mai puțini' : 'Arată toți (' + d.suppliersWithout.length + ')'}
              </button>
            )}
          </section>
        )}
      </div>
      {open && (
        <AccessDialog
          row={open}
          d={d}
          me={userId}
          busy={busy}
          run={run}
          go={go}
          initialLink={pendingLink?.key === open.key ? pendingLink.link : null}
          onClose={() => (setOpenKey(null), setPendingLink(null))}
          onAch={(u) => setAchUser(u)}
          onDocs={(u) => setDocsUser(u)}
        />
      )}
      {achUser && (
        <ProcurementRoleDialog
          user={achUser}
          team={d.team}
          onClose={() => setAchUser(null)}
          onSaved={async () => {
            setAchUser(null);
            await load();
            achUser.id === userId && onSelfChange?.();
          }}
        />
      )}
      {docsUser && (
        <DocsRoleDialog
          user={docsUser}
          team={d.team}
          onClose={() => setDocsUser(null)}
          onSaved={async () => {
            setDocsUser(null);
            await load();
            docsUser.id === userId && onSelfChange?.();
          }}
        />
      )}
      {newUser && <NewColleagueDialog busy={busy} run={run} onClose={() => setNewUser(false)} />}
      {newSupplier && (
        <NewSupplierAccountDialog
          supplier={newSupplier}
          busy={busy}
          run={run}
          onClose={() => setNewSupplier(null)}
          onDone={(x) => (
            setNewSupplier(null),
            x.link && !x.sent && setPendingLink({ key: 's:' + x.id, link: x.link }),
            setOpenKey('s:' + x.id)
          )}
        />
      )}
    </div>
  );
}

/** Linkul de activare, când e-mailul nu a putut fi trimis (colegul îl transmite el). */
function LinkBox({ link }) {
  if (!link) return null;
  return (
    <div className="acc-link">
      <small>E-mailul nu a putut fi trimis. Linkul de activare (personal, valabil 7 zile):</small>
      <span>
        <code>{link}</code>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            navigator.clipboard
              ?.writeText(link)
              .then(() => toast.success('Linkul a fost copiat.'))
              .catch(() => toast.error('Copiați linkul manual.'))
          }
        >
          <CopyIcon size={14} /> Copiază
        </Button>
      </span>
    </div>
  );
}

function AccessDialog({ row, d, me, busy, run, go, initialLink, onClose, onAch, onDocs }) {
  let [password, setPassword] = React.useState(''),
    [link, setLink] = React.useState(initialLink || null),
    r = row.raw,
    Icon = KIND_ICON[row.type];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="acc-dialog" autoPrimary={false}>
        <DialogHeader>
          <DialogTitle>
            <span className={'acc-avatar ' + row.type}>
              <Icon size={15} />
            </span>
            {row.name}
          </DialogTitle>
          <DialogDescription>
            {KIND_LABEL[row.type]} · {row.sub}
          </DialogDescription>
        </DialogHeader>
        <div className="acc-dialog-body" data-acc-dialog={row.type}>
          <dl className="acc-facts">
            <div>
              <dt>Stare</dt>
              <dd>
                <span className={'acc-state ' + row.state}>{row.stateText}</span>
                {row.online && <span className="acc-online">conectat acum</span>}
              </dd>
            </div>
            <div>
              <dt>Ultima intrare</dt>
              <dd>{when(row.last)}</dd>
            </div>
            {row.type === 'colleague' && (
              <>
                <div>
                  <dt>Oferte emise</dt>
                  <dd>
                    {r.offers}
                    {r.lastOfferAt ? ' · ultima ' + day(r.lastOfferAt) : ''}
                  </dd>
                </div>
                <div>
                  <dt>Cont creat</dt>
                  <dd>{day(r.createdAt)}</dd>
                </div>
              </>
            )}
            {row.type === 'client' && (
              <>
                <div>
                  <dt>Invitat</dt>
                  <dd>{when(r.invitedAt)}</dd>
                </div>
                <div>
                  <dt>Activat</dt>
                  <dd>{when(r.activatedAt)}</dd>
                </div>
              </>
            )}
            {row.type === 'supplier' && (
              <>
                <div>
                  <dt>Invitat</dt>
                  <dd>{when(r.invitedAt)}</dd>
                </div>
                <div>
                  <dt>Parola</dt>
                  <dd>{r.hasPassword ? 'aleasă de furnizor' : 'încă nealeasă'}</dd>
                </div>
              </>
            )}
          </dl>
          {row.type === 'colleague' && (
            <div className="acc-rights">
              <div className="acc-right">
                <span>
                  <b>Rol</b>
                  <small>
                    {r.id === me
                      ? 'Propriul rol nu se schimbă.'
                      : 'Administratorul vede costurile și formulele și gestionează conturile.'}
                  </small>
                </span>
                <select
                  className="native-choice"
                  aria-label="Rolul colegului"
                  value={r.role}
                  disabled={busy || r.id === me}
                  onChange={(e) => {
                    let role = e.target.value;
                    run(
                      () => apiRequest('accounts/role', { id: r.id, role }),
                      r.name + ' este acum ' + (role === 'admin' ? 'administrator' : 'agent') + '.',
                    );
                  }}
                >
                  <option value="agent">Agent</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="acc-right">
                <span>
                  <b>Ofertare</b>
                  <small>
                    {r.role === 'admin'
                      ? 'Da (administrator).'
                      : r.canOffer
                        ? 'Da: emite oferte din ediția activă a politicii, pentru clienții platformei.'
                        : 'Nu: contul este limitat la un singur modul (Achiziții sau Documente).'}
                  </small>
                </span>
              </div>
              <div className="acc-right">
                <span>
                  <b>Negociere sub politică</b>
                  <small>Poate oferta sub prețul din politica comercială (rămâne marcat în ofertă).</small>
                </span>
                {r.role === 'admin' ? (
                  <small className="acc-implicit">Da (administrator)</small>
                ) : (
                  <CheckboxField
                    checked={r.negotiator}
                    disabled={busy || !r.canOffer}
                    onChange={(on) =>
                      run(
                        () => apiRequest('users/negotiator', { id: r.id, enabled: on }),
                        on
                          ? r.name + ' poate negocia prețul sub politica comercială.'
                          : 'Dreptul de negociere a fost retras.',
                      )
                    }
                  >
                    Poate negocia
                  </CheckboxField>
                )}
              </div>
              <div className="acc-right">
                <span>
                  <b>Achiziții</b>
                  <small>{achRoleSummary(d.team, r)}</small>
                </span>
                <Button variant="outline" size="sm" disabled={busy} onClick={() => onAch(r)}>
                  Schimbă
                </Button>
              </div>
              <div className="acc-right">
                <span>
                  <b>Documente</b>
                  <small>{docsRoleSummary(d.team, r)}</small>
                </span>
                <Button variant="outline" size="sm" disabled={busy} onClick={() => onDocs(r)}>
                  Schimbă
                </Button>
              </div>
              <form
                className="acc-right"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(
                    () => apiRequest('users/update', { id: r.id, password }),
                    'Parola a fost schimbată. Colegul se autentifică din nou.',
                  ).then((x) => x && setPassword(''));
                }}
              >
                <span>
                  <b>Parolă nouă</b>
                  <small>Cel puțin 12 caractere.</small>
                </span>
                <span className="acc-inline">
                  <Input
                    type="password"
                    autoComplete="new-password"
                    aria-label={'Parolă nouă pentru ' + r.name}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Button type="submit" variant="outline" size="sm" disabled={busy || password.length < 12}>
                    Salvează
                  </Button>
                </span>
              </form>
            </div>
          )}
          {row.type === 'client' && <LinkBox link={link} />}
          {row.type === 'supplier' && <LinkBox link={link} />}
          <div className="acc-dialog-actions">
            {row.type === 'colleague' && r.id !== me && (
              <Button
                variant={r.active ? 'outline' : 'default'}
                disabled={busy}
                onClick={() =>
                  run(
                    () => apiRequest('users/update', { id: r.id, active: !r.active }),
                    r.active ? 'Contul a fost dezactivat.' : 'Contul a fost activat.',
                  )
                }
              >
                {r.active ? 'Dezactivează contul' : 'Activează contul'}
              </Button>
            )}
            {row.type === 'client' && (
              <>
                <Button
                  variant="ghost"
                  onClick={() => (onClose(), go?.('clients', { clientId: r.clientId, tab: 'prices' }))}
                >
                  Fișa clientului <ArrowUpRightIcon size={14} />
                </Button>
                {r.status !== 'disabled' && r.status !== 'active' && (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => apiRequest('portal-admin/invite', { clientId: r.clientId }),
                        (x) =>
                          x.sent
                            ? 'Invitația a fost trimisă din nou la ' + r.email + '.'
                            : 'Linkul nou este mai jos.',
                      ).then((x) => x && setLink(x.sent ? null : x.link))
                    }
                  >
                    Retrimite invitația
                  </Button>
                )}
                <Button
                  variant={r.status === 'disabled' ? 'default' : 'outline'}
                  disabled={busy}
                  onClick={() =>
                    run(
                      () =>
                        apiRequest('portal-admin/access', {
                          clientId: r.clientId,
                          enabled: r.status === 'disabled',
                        }),
                      r.status === 'disabled'
                        ? 'Accesul în portal a fost repornit.'
                        : 'Accesul în portal a fost oprit.',
                    )
                  }
                >
                  {r.status === 'disabled' ? 'Repornește accesul' : 'Oprește accesul'}
                </Button>
              </>
            )}
            {row.type === 'supplier' && (
              <>
                <Button
                  variant="ghost"
                  onClick={() => (onClose(), go?.('ach-suppliers', { id: r.supplierId }))}
                >
                  Fișa furnizorului <ArrowUpRightIcon size={14} />
                </Button>
                {r.active && !r.hasPassword && (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => apiRequest('ach/suser/invite', { id: r.id, send: true }),
                        (x) =>
                          x.sent ? 'Invitația a fost trimisă la ' + r.email + '.' : 'Linkul este mai jos.',
                      ).then((x) => x && setLink(x.sent ? null : x.link))
                    }
                  >
                    Trimite invitația
                  </Button>
                )}
                <Button
                  variant={r.active ? 'outline' : 'default'}
                  disabled={busy}
                  onClick={() =>
                    run(
                      () => apiRequest('ach/suser/access', { id: r.id, enabled: !r.active }),
                      r.active
                        ? 'Accesul furnizorului a fost oprit.'
                        : 'Accesul furnizorului a fost repornit.',
                    )
                  }
                >
                  {r.active ? 'Oprește accesul' : 'Repornește accesul'}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NewColleagueDialog({ busy, run, onClose }) {
  let [f, setF] = React.useState({ name: '', username: '', password: '', role: 'agent' }),
    set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="acc-dialog">
        <DialogHeader>
          <DialogTitle>Coleg nou</DialogTitle>
          <DialogDescription>
            Contul personal al colegului. Accesul la Achiziții, Documente și negocierea sub politică se dau
            apoi din lista de conturi.
          </DialogDescription>
        </DialogHeader>
        <form
          className="acc-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => apiRequest('users/create', f), 'Contul lui ' + f.name + ' a fost creat.').then(
              (x) => x && onClose(),
            );
          }}
        >
          <Field label="Nume și prenume">
            <Input value={f.name} onChange={set('name')} autoComplete="off" />
          </Field>
          <Field label="Utilizator" hint="Litere mici, fără diacritice. Ex.: ion.popescu">
            <Input
              value={f.username}
              onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase().trim() })}
              autoComplete="off"
            />
          </Field>
          <Field label="Parolă (cel puțin 12 caractere)">
            <Input
              type="password"
              autoComplete="new-password"
              value={f.password}
              onChange={set('password')}
            />
          </Field>
          <Field label="Rol">
            <select className="native-choice" aria-label="Rol" value={f.role} onChange={set('role')}>
              <option value="agent">Agent (ofertează, vede prețurile comerciale)</option>
              <option value="admin">Administrator (costuri, formule, conturi)</option>
            </select>
          </Field>
          <div className="acc-dialog-actions">
            <Button type="button" variant="ghost" onClick={onClose}>
              Renunță
            </Button>
            <Button
              type="submit"
              disabled={busy || !f.name.trim() || f.username.length < 3 || f.password.length < 12}
            >
              Creează contul
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NewSupplierAccountDialog({ supplier, busy, run, onClose, onDone }) {
  let [email, setEmail] = React.useState(supplier.email || ''),
    [name, setName] = React.useState(''),
    [send, setSend] = React.useState(true);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="acc-dialog">
        <DialogHeader>
          <DialogTitle>Cont în portal · {supplier.supplier}</DialogTitle>
          <DialogDescription>
            Furnizorul vede comenzile noastre, le confirmă, trimite documente și prețuri actualizate.
          </DialogDescription>
        </DialogHeader>
        <form
          className="acc-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              async () => {
                let r = await apiRequest('ach/suser/save', {
                  supplierId: supplier.supplierId,
                  email: email.trim(),
                  name: name.trim() || null,
                });
                let inv = await apiRequest('ach/suser/invite', { id: r.id, send });
                return { ...inv, id: r.id };
              },
              (x) => (x.sent ? 'Contul a fost creat și invitația trimisă.' : 'Contul a fost creat.'),
            ).then((x) => x && onDone(x));
          }}
        >
          <Field label="E-mail (utilizatorul furnizorului)">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Persoana de contact" hint="Opțional.">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <CheckboxField checked={send} onChange={setSend}>
            Trimite acum invitația pe e-mail
          </CheckboxField>
          <div className="acc-dialog-actions">
            <Button type="button" variant="ghost" onClick={onClose}>
              Renunță
            </Button>
            <Button type="submit" disabled={busy || !/^\S+@\S+\.\S+$/.test(email.trim())}>
              Creează contul
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

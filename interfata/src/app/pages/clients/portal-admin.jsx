import * as React from 'react';
import { toast } from 'sonner';
import './clients.css';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { Field, Input } from '../../components/ui/form-controls';
import { apiRequest, formatNumber, segmentNames } from '../../lib/format';

// Portalul clienților, partea echipei: invitația (adresa o stabilim noi), oprirea accesului, cererile primite.

var fmt = (d) => (d ? new Date(d).toLocaleDateString('ro-RO') : '');

export function portalLabel(p) {
  if (!p) return 'Fără acces în portal';
  if (p.status === 'disabled') return 'Acces în portal oprit';
  if (p.status === 'active')
    return 'Activ în portal' + (p.lastLoginAt ? ' · ultima vizită ' + fmt(p.lastLoginAt) : '');
  return p.invitePending
    ? 'Invitat ' + fmt(p.invitedAt) + ' · activare până la ' + fmt(p.inviteExpires)
    : 'Invitația a expirat';
}

/** Starea accesului și acțiunile (invitare / retrimitere / oprire / repornire). */
export function PortalAccess({ client, portal, onChanged }) {
  let [dialog, setDialog] = React.useState(null),
    [email, setEmail] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [link, setLink] = React.useState(null);
  async function invite() {
    setBusy(true);
    try {
      let r = await apiRequest('portal-admin/invite', { clientId: client.id, email });
      if (r.sent) {
        toast.success('Invitația a fost trimisă la ' + email + '.');
        setDialog(null);
      } else setLink({ url: r.link, message: r.message });
      onChanged();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function access(enabled) {
    try {
      await apiRequest('portal-admin/access', { clientId: client.id, enabled });
      toast.success(enabled ? 'Accesul în portal a fost repornit.' : 'Accesul în portal a fost oprit.');
      onChanged();
    } catch (e) {
      toast.error(e.message);
    }
  }
  let status = portal?.status,
    unverified = !client.company && client.segment !== 'retail';
  return (
    <div className="portal-access">
      <span className={'chip ' + (status === 'active' ? 'green' : status === 'invited' ? 'amber' : '')}>
        {portalLabel(portal)}
      </span>
      {status !== 'disabled' && (
        <Button
          size="sm"
          variant="outline"
          disabled={unverified && status !== 'active'}
          title={unverified ? 'Verifică mai întâi CUI-ul clientului la ANAF (Editează).' : undefined}
          onClick={() => {
            setEmail(portal?.email || client.email || '');
            setLink(null);
            setDialog('invite');
          }}
        >
          {status === 'active'
            ? 'Schimbă adresa / link nou'
            : status === 'invited'
              ? 'Retrimite invitația'
              : 'Invită în portal'}
        </Button>
      )}
      {status === 'active' || status === 'invited' ? (
        <Button size="sm" variant="ghost" onClick={() => access(false)}>
          Oprește accesul
        </Button>
      ) : status === 'disabled' ? (
        <Button size="sm" variant="outline" onClick={() => access(true)}>
          Repornește accesul
        </Button>
      ) : null}
      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="admin-dialog portal-invite-dialog">
          <DialogHeader>
            <DialogTitle>Acces în portalul clienților · {client.name}</DialogTitle>
            <DialogDescription>
              Clientul primește un e-mail cu un link personal (valabil 7 zile) prin care își alege parola. În
              portal vede doar produsele și prețurile lui, calculate după politica comercială activă, și ne
              poate trimite cereri.
            </DialogDescription>
          </DialogHeader>
          {link ? (
            <div className="portal-link">
              <p className="flex-warn">
                {link.message} Trimiteți clientului linkul de mai jos (valabil 7 zile):
              </p>
              <Input
                readOnly
                aria-label="Linkul de activare"
                value={link.url}
                onFocus={(e) => e.target.select()}
              />
              <div className="flex-item-actions">
                <Button
                  variant="outline"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(link.url)
                      .then(() => toast.success('Linkul a fost copiat.'))
                  }
                >
                  Copiază linkul
                </Button>
                <Button onClick={() => setDialog(null)}>Gata</Button>
              </div>
            </div>
          ) : (
            <>
              <Field label="Adresa de e-mail a clientului (utilizatorul din portal)">
                <Input
                  aria-label="E-mail portal"
                  type="email"
                  value={email}
                  maxLength={250}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              {portal?.status === 'active' && portal.email !== email.trim().toLowerCase() && (
                <p className="flex-warn">
                  Adresă nouă: contul se reactivează, iar parola veche nu mai este valabilă.
                </p>
              )}
              <div className="flex-item-actions">
                <Button variant="outline" onClick={() => setDialog(null)}>
                  Renunță
                </Button>
                <Button disabled={busy || !/^\S+@\S+\.\S+$/.test(email.trim())} onClick={invite}>
                  {busy ? 'Se trimite…' : 'Trimite invitația'}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Cererile trimise de client din portal: pozițiile, prețurile calculate atunci, mesajul. */
export function PortalRequests({ requests, onOffer, onChanged }) {
  async function setStatus(r, status) {
    try {
      await apiRequest('portal-admin/request', { id: r.id, status });
      onChanged();
    } catch (e) {
      toast.error(e.message);
    }
  }
  if (!requests.length)
    return <p className="muted panel-pad">Nicio cerere din portal. Clientul le trimite din „Lista mea”.</p>;
  return (
    <div className="portal-requests">
      {requests.map((r) => (
        <section key={r.id} className="client-order">
          <div className="portal-request-head">
            <h4>
              {r.number}
              <span className={'chip ' + (r.status === 'new' ? 'amber' : 'green')}>
                {r.status === 'offered'
                  ? 'Ofertată · ' + r.offerNumber
                  : r.status === 'done'
                    ? 'Preluată'
                    : 'Nouă'}
              </span>
            </h4>
            <small className="muted">
              {fmt(r.createdAt)} · {r.email} ·{' '}
              {r.delivery === 'truck'
                ? 'livrare ELECTRIC' + (r.address ? ' la ' + r.address : '')
                : 'ridicare de la fabrică'}{' '}
              · {formatNumber(r.total, 2)} lei {r.vat}
            </small>
            <span className="portal-request-actions">
              <Button size="sm" onClick={() => onOffer(r)}>
                Ofertează
              </Button>
              {r.status !== 'offered' && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setStatus(r, r.status === 'done' ? 'new' : 'done')}
                >
                  {r.status === 'done' ? 'Redeschide' : 'Marchează preluată'}
                </Button>
              )}
            </span>
          </div>
          <table className="client-table">
            <thead>
              <tr>
                <th>Produs</th>
                <th className="num">Cantitate</th>
                <th className="num">Preț calculat</th>
                <th className="num">Valoare</th>
              </tr>
            </thead>
            <tbody>
              {r.lines.map((l, i) => (
                <tr key={i}>
                  <td>
                    <b>{l.name}</b>
                    <small>{l.spec}</small>
                    {l.belowMinimum && <small className="flex-warn">Sub minim · {l.minimumText}</small>}
                  </td>
                  <td className="num">
                    {formatNumber(l.quantity, l.unit === 'kg' && l.quantity % 1 ? 2 : 0)} {l.unit}
                    {l.packagingLabel && <small>{l.packagingLabel.split(' · ')[0]}</small>}
                  </td>
                  <td className="num">
                    {l.ok ? formatNumber(l.unitPrice, 4) + ' lei/' + l.unit : l.request ? 'la cerere' : '—'}
                  </td>
                  <td className="num">
                    {l.ok ? formatNumber(l.total, 2) + ' lei' : l.request ? 'de ofertat' : l.error || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.note && <p className="info-note">Mesajul clientului: {r.note}</p>}
        </section>
      ))}
    </div>
  );
}

/**
 * 2.17.0 · Cererile de ofertă din portal, pentru agent (pagina de ofertare) și administrator (Privire de ansamblu):
 * clientul, categoria lui, produsele cerute. „Ofertează” deschide oferta precompletată (adăugată la oferta clientului);
 * la emitere, cererea devine „Ofertată” și clientul vede prețurile în portal.
 */
// Cardul rămâne deschis/închis între pagini și după emiterea ofertei (aceeași sesiune).
var cardOpen = false;
export function PortalRequestsCard({ onOffer, active }) {
  let [list, setList] = React.useState(null),
    [open, setOpenState] = React.useState(cardOpen),
    setOpen = (v) => ((cardOpen = v), setOpenState(v)),
    load = React.useCallback(
      () =>
        apiRequest('portal-admin/requests')
          .then((r) => (setList(r.requests), r.requests.some((x) => x.status === 'new') && setOpen(true)))
          .catch(() => setList([])),
      [],
    );
  React.useEffect(() => {
    load();
  }, [load]);
  let fresh = (list || []).filter((r) => r.status === 'new');
  if (!list || !list.length) return null;
  return (
    <section className={'panel portal-requests-card' + (fresh.length ? ' has-new' : '')} data-portal-requests>
      <button type="button" className="portal-requests-card-head" onClick={() => setOpen(!open)}>
        <b>Cereri de ofertă din portal</b>
        <span className={'chip ' + (fresh.length ? 'amber' : 'green')}>
          {fresh.length ? fresh.length + (fresh.length === 1 ? ' nouă' : ' noi') : 'nicio cerere nouă'}
        </span>
        <small className="muted">{open ? 'Ascunde' : 'Vezi cererile'}</small>
      </button>
      {open && (
        <div className="portal-requests-card-list">
          {list.map((r) => (
            <div key={r.id} className="portal-requests-card-row" data-portal-request={r.number}>
              <div>
                <b>{r.client.name}</b>
                {r.status === 'done' && <span className="chip green">Preluată</span>}
                <small className="muted">
                  {' · '}
                  {segmentNames[r.client.segment] || r.client.segment}
                  {r.client.city ? ' · ' + r.client.city : ''}
                  {' · '}
                  {r.number} · {fmt(r.createdAt)}
                </small>
                <ul>
                  {r.lines.slice(0, 6).map((l, i) => (
                    <li key={i}>
                      {l.name} — {formatNumber(l.quantity, l.unit === 'kg' && l.quantity % 1 ? 2 : 0)}{' '}
                      {l.unit}
                      {l.request && <em> · la cerere</em>}
                    </li>
                  ))}
                  {r.lines.length > 6 && <li>… și încă {r.lines.length - 6}</li>}
                </ul>
                {r.note && <small className="muted">Mesaj: {r.note}</small>}
              </div>
              {r.status === 'offered' ? (
                <span className="chip green">Ofertată · {r.offerNumber}</span>
              ) : r.id === active ? (
                <span className="chip amber" title="Oferta se emite cu „Generează lista”">
                  În ofertare
                </span>
              ) : (
                <Button size="sm" onClick={() => onOffer(r)}>
                  Ofertează
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

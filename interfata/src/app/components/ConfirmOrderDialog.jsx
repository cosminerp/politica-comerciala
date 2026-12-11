import * as React from 'react';
import '../pages/clients/clients.css';
import { toast } from 'sonner';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/button-dialog';
import { Field, Textarea, UnitNumberInput } from './ui/form-controls';
import { apiRequest, formatNumber } from '../lib/format';
import { randomId } from '../pages/SalesWizard';

// Confirmarea comenzii din oferta emisă: cantitățile comandate se verifică din nou față de minimul de fabricație
// (în bucăți la reperele cu minim în bucăți). Comanda păstrează gramajul, configurația și prețul din ofertă.

function check(l, q) {
  if (!l.minimum || !(q > 0)) return { ok: q > 0 };
  let kg = l.kgPerUnit != null ? q * l.kgPerUnit : null,
    pcs = kg != null && l.flex?.netGrams ? (kg * 1e3) / l.flex.netGrams : null,
    ok =
      l.minimum.unit === 'buc'
        ? pcs != null && Math.floor(pcs + 1e-6) >= l.minimum.qty
        : kg != null && kg + 1e-9 >= l.minimum.qty;
  return { ok, kg, pcs };
}

export function ConfirmOrderDialog({ offer, onClose, onConfirmed }) {
  let [rows, setRows] = React.useState({}),
    [note, setNote] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    key = React.useRef('');
  React.useEffect(() => {
    if (!offer) return;
    key.current = randomId();
    setNote('');
    setRows(Object.fromEntries(offer.lines.map((l) => [l.key ?? l.id, { on: true, quantity: l.quantity }])));
  }, [offer]);
  if (!offer) return null;
  let lines = offer.lines.map((l) => ({ l, k: l.key ?? l.id, r: rows[l.key ?? l.id] || { on: false } })),
    chosen = lines.filter((x) => x.r.on),
    bad = chosen.filter((x) => !check(x.l, x.r.quantity).ok),
    total = chosen.reduce((s, x) => s + (x.r.quantity > 0 ? x.l.unitPrice * x.r.quantity : 0), 0);
  async function confirm() {
    setBusy(true);
    try {
      await apiRequest('quote/' + offer.id + '/confirm', {
        requestKey: key.current,
        note,
        lines: chosen.map((x) => ({ key: x.k, quantity: x.r.quantity })),
      });
      toast.success('Comanda a fost confirmată și păstrată în fișa clientului.');
      onConfirmed();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={!!offer} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog confirm-order-dialog">
        <DialogHeader>
          <DialogTitle>Confirmă comanda · {offer.number}</DialogTitle>
          <DialogDescription>
            {offer.customer} · prețurile din ofertă ({offer.retail ? 'cu TVA' : 'fără TVA'}). Cantitățile sub
            minimul de fabricație nu se pot confirma.
          </DialogDescription>
        </DialogHeader>
        <table className="client-table">
          <thead>
            <tr>
              <th />
              <th>Produs</th>
              <th>Cantitate comandată</th>
              <th className="num">Echivalent</th>
              <th className="num">Preț</th>
            </tr>
          </thead>
          <tbody>
            {lines.map(({ l, k, r }) => {
              let c = check(l, r.quantity);
              return (
                <tr key={k}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={'Comandă ' + l.name}
                      checked={!!r.on}
                      onChange={(e) => setRows((x) => ({ ...x, [k]: { ...r, on: e.target.checked } }))}
                    />
                  </td>
                  <td>
                    <b>{l.name}</b>
                    <small>
                      {l.flex?.spec ||
                        [l.neck, l.grams != null ? formatNumber(l.grams, 2) + ' g' : '']
                          .filter(Boolean)
                          .join(' · ')}
                    </small>
                    {l.minimum?.text && <small className={c.ok ? '' : 'flex-warn'}>{l.minimum.text}</small>}
                  </td>
                  <td>
                    <UnitNumberInput
                      unit={l.unit}
                      label={'Cantitate comandată ' + l.name}
                      disabled={!r.on}
                      value={r.quantity}
                      onChange={(v) => setRows((x) => ({ ...x, [k]: { ...r, quantity: v } }))}
                    />
                  </td>
                  <td className="num">
                    {c.kg != null ? formatNumber(c.kg, 1) + ' kg' : '—'}
                    {c.pcs != null && <small>{formatNumber(Math.floor(c.pcs + 1e-6), 0)} buc</small>}
                  </td>
                  <td className="num">
                    {formatNumber(l.unitPrice, offer.retail ? 2 : (offer.priceDecimals ?? 4))} lei/{l.unit}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Field label="Observații (opțional)">
          <Textarea value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <p className={bad.length ? 'flex-warn' : 'muted'}>
          {bad.length
            ? 'Sub minim: ' + bad.map((x) => x.l.name).join(', ') + '.'
            : chosen.length +
              ' poziții · valoare ' +
              formatNumber(total, 2) +
              ' lei ' +
              (offer.retail ? 'cu TVA' : 'fără TVA')}
        </p>
        <div className="flex-item-actions">
          <Button variant="outline" onClick={onClose}>
            Renunță
          </Button>
          <Button
            disabled={busy || !chosen.length || bad.length > 0 || chosen.some((x) => !(x.r.quantity > 0))}
            onClick={confirm}
          >
            Confirmă comanda
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

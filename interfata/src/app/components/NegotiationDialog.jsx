import * as React from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/button-dialog';
import { Field, Input, UnitNumberInput } from './ui/form-controls';
import { formatNumber } from '../lib/format';

// Prețul negociat al unei poziții (sub politica comercială), înainte de emitere.
// Lista și minimul vin de la server, cu aceleași reguli ca la emitere: dacă există o negociere anterioară
// la același client și produs, reducerea nu poate crește (creșterile de cheltuieli se transmit în preț).

var fmt = (v, d) => formatNumber(v, d);

export function NegotiationDialog({ target, current, check, onSave, onClear, onClose }) {
  let [info, setInfo] = React.useState(null),
    [error, setError] = React.useState(''),
    [value, setValue] = React.useState(null),
    [reason, setReason] = React.useState('');
  React.useEffect(() => {
    if (!target) return;
    (setInfo(null), setError(''), setValue(current?.price ?? null), setReason(current?.reason ?? ''));
    let stop = false;
    check(target.id)
      .then((r) => stop || (setInfo(r), current?.price == null && setValue(r.floor?.floor ?? null)))
      .catch((e) => stop || setError(e.message));
    return () => {
      stop = true;
    };
  }, [target?.id]);
  let d = info?.decimals ?? 4,
    floor = info?.floor?.floor ?? null,
    tooHigh = info && value != null && value >= info.listPrice,
    underFloor = info && floor != null && value != null && value < floor - 1e-9,
    blocked = !info || value == null || !(value > 0) || tooHigh || (underFloor && !info.admin),
    pct = info && value != null && value > 0 ? (1 - value / info.listPrice) * 100 : null;
  return (
    <Dialog open={!!target} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog negotiation-dialog">
        <DialogHeader>
          <DialogTitle>Preț negociat · {target?.name}</DialogTitle>
          <DialogDescription>
            Prețul sub politica comercială apare în ofertă în locul prețului de listă. Administratorul vede
            fiecare preț negociat în „Prețuri negociate”.
          </DialogDescription>
        </DialogHeader>
        {!info && !error && <p className="muted">Se calculează prețul de listă…</p>}
        {error && <p className="flex-warn">{error}</p>}
        {info && (
          <div className="negotiation-body">
            <div className="negotiation-list">
              <span>Preț de listă ({info.client || 'fără client'})</span>
              <b>
                {fmt(info.listPrice, d)} lei/{info.unit}
              </b>
              <small>{info.retail ? 'TVA inclus' : 'fără TVA'}</small>
            </div>
            {info.floor ? (
              <div className="negotiation-floor">
                <p>
                  Ultima negociere la acest client: <b>{fmt(info.floor.prevPrice, d)}</b> (lista de atunci{' '}
                  {fmt(info.floor.prevList, d)}) · {info.floor.number} · {info.floor.edition}.
                </p>
                <p>
                  {info.floor.increase > 0
                    ? 'De atunci prețul de listă a crescut cu ' +
                      fmt(info.floor.increase, d) +
                      ' lei (cheltuieli suplimentare): creșterea se transmite în preț.'
                    : info.floor.increase < 0
                      ? 'De atunci prețul de listă a scăzut cu ' + fmt(-info.floor.increase, d) + ' lei.'
                      : 'Prețul de listă nu s-a schimbat de atunci.'}{' '}
                  Minim acum: <b>{fmt(info.floor.floor, d)} lei</b>.
                </p>
                <Button size="sm" variant="outline" onClick={() => setValue(info.floor.floor)}>
                  Folosește minimul ({fmt(info.floor.floor, d)})
                </Button>
              </div>
            ) : (
              <p className="muted negotiation-first">
                Prima negociere pentru acest produs la acest client: prețul poate fi orice valoare sub listă.
              </p>
            )}
            {info.machines?.length > 0 && (
              <div className="negotiation-machines" data-negotiation-machines={info.machines.length}>
                <p>
                  <b>Pe utilaj anume.</b> Prețul de listă folosește media familiei de utilaje; pentru o
                  negociere mai strânsă, alege utilajul pe care se produce:
                </p>
                <ul>
                  {info.machines.map((m) => {
                    let below = m.ok && m.price < info.listPrice - 1e-9,
                      label = 'Calculat pe utilajul ' + m.name + ' (familia ' + m.group + ')';
                    return (
                      <li key={m.id}>
                        <button
                          type="button"
                          data-machine={m.id}
                          disabled={!below}
                          aria-pressed={value === m.price && reason === label}
                          title={
                            m.ok
                              ? below
                                ? 'Folosește prețul pe acest utilaj'
                                : 'Peste prețul de listă'
                              : m.error
                          }
                          onClick={() => (setValue(m.price), setReason(label))}
                        >
                          <span className="nm-name">
                            <b>{m.name}</b>
                            <small>familia {m.group}</small>
                          </span>
                          <span className="nm-price">
                            <b>{m.ok ? fmt(m.price, d) : '—'}</b>
                            <small>
                              {!m.ok
                                ? m.error
                                : below
                                  ? '−' + fmt((1 - m.price / info.listPrice) * 100, 1) + '%'
                                  : 'peste listă'}
                            </small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <div className="negotiation-inputs">
              <Field label="Preț negociat">
                <UnitNumberInput
                  unit={'lei / ' + info.unit}
                  label="Preț negociat"
                  value={value}
                  placeholder={fmt(info.listPrice, d)}
                  onChange={setValue}
                />
              </Field>
              <Field label="Motiv (opțional)">
                <Input
                  aria-label="Motivul prețului negociat"
                  value={reason}
                  maxLength={300}
                  placeholder="ex. concurentul X oferă 0,295"
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
            </div>
            {pct != null && !tooHigh && (
              <p className="muted">
                Reducere față de listă: {fmt(info.listPrice - value, d)} lei ({fmt(pct, 1)}%).
              </p>
            )}
            {tooHigh && <p className="flex-warn">Prețul negociat trebuie să fie sub prețul de listă.</p>}
            {underFloor && (
              <p className="flex-warn">
                {info.admin
                  ? 'Sub minimul calculat (' +
                    fmt(floor, d) +
                    '). Ca administrator puteți emite; prețul rămâne marcat.'
                  : info.message}
              </p>
            )}
          </div>
        )}
        <div className="flex-item-actions">
          {current && (
            <Button variant="ghost" onClick={onClear}>
              Revino la prețul de listă
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Renunță
          </Button>
          <Button disabled={blocked} onClick={() => onSave({ price: value, reason: reason.trim() })}>
            Aplică prețul negociat
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

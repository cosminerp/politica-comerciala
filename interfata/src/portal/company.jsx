import * as React from 'react';
import { portalApi } from './api';
import { date } from './format';
import { CheckIcon, ShieldIcon } from './icons';

// Datele firmei: sediul social (preluat din registrul ANAF, confirmat de client) și adresa de descărcare.
// Se completează obligatoriu la activarea contului și se pot actualiza oricând din „Contul meu”.

var blank = () => ({ street: '', city: '', county: '', postalCode: '' });
var pick = (a) =>
  a ? { ...blank(), ...a, county: a.county || '', postalCode: a.postalCode || '' } : blank();
var complete = (a) => !!(a.street.trim() && a.city.trim() && a.county);
var postalOk = (a) => !a.postalCode.trim() || /^\d{6}$/.test(a.postalCode.trim());

export function addressLine(a, counties) {
  if (!a) return '';
  let county = counties.find((c) => c.id === a.county)?.name || '';
  /bucure[sșş]ti/i.test(a.city || '') && (county = '');
  return [a.street, a.city, county && 'jud. ' + county, a.postalCode].filter(Boolean).join(', ');
}

function AddressFields({ value, onChange, counties, prefix }) {
  let set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="p-address">
      <label className="p-field p-span">
        <span>Stradă, număr, bloc, etaj</span>
        <input
          aria-label={prefix + ' · strada'}
          autoComplete="off"
          maxLength={300}
          value={value.street}
          onChange={set('street')}
        />
      </label>
      <label className="p-field">
        <span>Localitate</span>
        <input
          aria-label={prefix + ' · localitatea'}
          maxLength={200}
          value={value.city}
          onChange={set('city')}
        />
      </label>
      <label className="p-field">
        <span>Județ</span>
        <select
          className="p-select"
          aria-label={prefix + ' · județul'}
          value={value.county}
          onChange={set('county')}
        >
          <option value="">Alegeți județul</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="p-field">
        <span>Cod poștal</span>
        <input
          aria-label={prefix + ' · codul poștal'}
          inputMode="numeric"
          maxLength={6}
          value={value.postalCode}
          onChange={set('postalCode')}
        />
      </label>
    </div>
  );
}

/** Formularul datelor firmei (activare sau modificare). */
export function CompanyForm({ me, onSaved, onCancel, submitLabel = 'Confirmă datele' }) {
  let p = me.profile,
    counties = me.counties,
    retail = p.retail,
    [hq, setHq] = React.useState(() => pick(p.hq || p.registry?.hq)),
    [same, setSame] = React.useState(() => !retail && (p.confirmedAt ? p.deliverySame : true)),
    [delivery, setDelivery] = React.useState(() => pick(p.delivery)),
    [notes, setNotes] = React.useState(p.deliveryNotes || ''),
    [contact, setContact] = React.useState(p.contactName || ''),
    [phone, setPhone] = React.useState(p.phone || ''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    deliveryOk = (!retail && same) || complete(delivery),
    ready =
      (retail || complete(hq)) &&
      deliveryOk &&
      postalOk(hq) &&
      postalOk(delivery) &&
      contact.trim() &&
      phone.replace(/\D/g, '').length >= 6;
  async function submit(e) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError('');
    try {
      let r = await portalApi('profile', {
        hq: retail ? null : hq,
        deliverySame: !retail && same,
        delivery: !retail && same ? null : delivery,
        deliveryNotes: notes,
        contactName: contact,
        phone,
      });
      await onSaved(r.profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="p-company-form" onSubmit={submit}>
      <div className="p-company-id">
        <b>{p.name}</b>
        <span>
          {[p.cui && 'CUI ' + p.cui, p.regCom].filter(Boolean).join(' · ')}
          {p.verified && (
            <em className="p-chip ok">
              <ShieldIcon size={12} /> verificat în registrul ANAF
            </em>
          )}
        </span>
      </div>
      {!retail && (
        <fieldset>
          <legend>
            Sediul social
            {p.registry && !p.confirmedAt && (
              <small>Preluat din registrul ANAF. Corectați dacă s-a schimbat.</small>
            )}
          </legend>
          <AddressFields value={hq} onChange={setHq} counties={counties} prefix="Sediul social" />
        </fieldset>
      )}
      <fieldset>
        <legend>
          {retail ? 'Adresa de livrare' : 'Adresa de descărcare a mărfii'}
          <small>Aici livrăm marfa când alegeți transportul ELECTRIC.</small>
        </legend>
        {!retail && (
          <label className="p-check">
            <input
              type="checkbox"
              checked={same}
              onChange={(e) => {
                setSame(e.target.checked);
                // Altă adresă: pornim de la localitatea și județul sediului.
                !e.target.checked &&
                  !delivery.street &&
                  !delivery.city &&
                  setDelivery((d) => ({ ...d, city: hq.city, county: hq.county }));
              }}
            />
            <span className="p-check-box">
              <CheckIcon size={14} />
            </span>
            <span>Adresa de descărcare este aceeași cu sediul social</span>
          </label>
        )}
        {(retail || !same) && (
          <AddressFields
            value={delivery}
            onChange={setDelivery}
            counties={counties}
            prefix={retail ? 'Adresa de livrare' : 'Adresa de descărcare'}
          />
        )}
        <label className="p-field">
          <span>Indicații pentru descărcare (opțional)</span>
          <input
            aria-label="Indicații pentru descărcare"
            maxLength={500}
            placeholder="program de primire, rampă, acces camion…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </fieldset>
      <fieldset>
        <legend>Persoana de contact pentru comenzi și livrări</legend>
        <div className="p-address two">
          <label className="p-field">
            <span>Nume și prenume</span>
            <input
              aria-label="Persoana de contact"
              autoComplete="name"
              maxLength={250}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </label>
          <label className="p-field">
            <span>Telefon</span>
            <input
              aria-label="Telefon"
              type="tel"
              autoComplete="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>
      </fieldset>
      {(!postalOk(hq) || !postalOk(delivery)) && <p className="p-error">Codul poștal are 6 cifre.</p>}
      {error && <p className="p-error">{error}</p>}
      <div className="p-company-actions">
        {onCancel && (
          <button type="button" className="p-btn" onClick={onCancel}>
            Renunță
          </button>
        )}
        <button className="p-btn primary" disabled={busy || !ready}>
          {busy ? 'Se salvează…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

/** Rezumatul datelor firmei, în „Contul meu”. */
export function CompanySummary({ me }) {
  let p = me.profile;
  return (
    <dl className="p-company-sum">
      {!p.retail && (
        <>
          <dt>Sediul social</dt>
          <dd>{p.hqText || '—'}</dd>
        </>
      )}
      <dt>{p.retail ? 'Adresa de livrare' : 'Adresa de descărcare'}</dt>
      <dd>
        {p.deliverySame ? 'Aceeași cu sediul social' : p.deliveryText || '—'}
        {p.deliveryNotes && <small>{p.deliveryNotes}</small>}
      </dd>
      <dt>Persoana de contact</dt>
      <dd>{[p.contactName, p.phone].filter(Boolean).join(' · ') || '—'}</dd>
      {p.confirmedAt && (
        <>
          <dt>Confirmate</dt>
          <dd>{date(p.confirmedAt)}</dd>
        </>
      )}
    </dl>
  );
}

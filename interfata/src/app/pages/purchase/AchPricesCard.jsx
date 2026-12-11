import * as React from 'react';
import { RelatedCard } from '../../components/record/Record';
import { ClipboardCheckIcon } from '../../icons';
import { apiRequest, formatNumber } from '../../lib/format';
import { focusTo } from '../../lib/focus';
import {
  addPurchaseOffer,
  currencyLabel,
  setPurchaseBase,
  unitLabel,
  updatePurchaseOffer,
} from '../../engine/purchase';

// „Cost de achiziție” ← Achiziții: prețurile furnizorilor (concurenți care produc același produs) din modulul de
// achiziții, pentru produsele legate. Administratorul le preia ca furnizor în ediția de lucru; modelul de vânzare
// (fabricat / cumpărat) nu se schimbă de aici.

var fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

export function AchPricesCard({ state, product, offers, safe, locked, onSelect }) {
  let [rows, setRows] = React.useState(null),
    [error, setError] = React.useState('');
  React.useEffect(() => {
    let live = true;
    setRows(null);
    apiRequest('ach/commercial/' + encodeURIComponent(product.id))
      .then((r) => live && setRows(r.prices))
      .catch((e) => live && setError(e.status === 403 ? '' : e.message));
    return () => (live = false);
  }, [product.id]);
  if (error) return null;
  if (!rows || !rows.length) return null;
  let nameOf = (o) => state.suppliers.find((s) => s.id === o.supplierId)?.name || o.supplierName || '',
    match = (r) =>
      offers.find((o) => o.ach?.supplierId === r.supplierId || fold(nameOf(o)) === fold(r.supplierName));
  function take(r) {
    let existing = match(r),
      id = existing?.id || 'po-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36)),
      note = 'Preț din Achiziții: ' + r.supplierName + ', ' + r.display;
    safe((s) => {
      if (!existing)
        addPurchaseOffer(s, product.id, {
          id,
          currency: r.offer.currency,
          unit: r.offer.unit,
          price: r.offer.price,
          note,
        });
      else {
        let o = s.purchaseOffers.find((x) => x.id === id);
        (o.currency !== r.offer.currency || o.unit !== r.offer.unit) &&
          updatePurchaseOffer(s, id, { currency: r.offer.currency, unit: r.offer.unit });
        setPurchaseBase(s, id, r.offer.price, note);
      }
      let o = s.purchaseOffers.find((x) => x.id === id);
      o.supplierId || (o.supplierName = r.supplierName);
      o.ach = { supplierId: r.supplierId, priceId: r.priceId, at: new Date().toISOString() };
    }) && onSelect?.(id);
  }
  return (
    <RelatedCard icon={ClipboardCheckIcon} tone="orange" title="Prețuri din Achiziții" count={rows.length}>
      <ul className="ach-mini-list purchase-ach">
        {rows.map((r) => {
          let o = match(r),
            same =
              o &&
              o.activePrice != null &&
              o.currency === r.offer?.currency &&
              o.unit === r.offer?.unit &&
              Math.abs(o.activePrice - r.offer.price) < 1e-9;
          return (
            <li key={r.priceId}>
              <div>
                <b>{r.supplierName}</b>
                <small>
                  {r.display}
                  {r.offer
                    ? ' → ' +
                      formatNumber(r.offer.price, 4) +
                      ' ' +
                      currencyLabel(r.offer.currency) +
                      ' / ' +
                      unitLabel(r.offer.unit)
                    : ''}
                  {r.expired
                    ? ' · expirat'
                    : r.validTo
                      ? ' · până la ' + new Date(r.validTo + 'T00:00:00').toLocaleDateString('ro-RO')
                      : ''}
                </small>
                {r.note && <small>{r.note}</small>}
              </div>
              {!locked && r.offer && (
                <button
                  type="button"
                  className="rec-btn neutral"
                  disabled={same}
                  onClick={() => take(r)}
                  title={same ? 'Prețul este deja preluat' : undefined}
                >
                  {same ? 'Preluat' : o ? 'Actualizează prețul' : 'Preia ca furnizor'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="ach-fine">
        Prețul preluat intră în ediția de lucru. Produsul rămâne fabricat sau cumpărat cum l-ai setat tu.
      </p>
    </RelatedCard>
  );
}

/** În fișa produsului (Produse): câte prețuri de la alți producători există în Achiziții pentru acest produs. */
export function AchHint({ productId, go }) {
  let [rows, setRows] = React.useState(null);
  React.useEffect(() => {
    let live = true;
    apiRequest('ach/commercial/' + encodeURIComponent(productId))
      .then((r) => live && setRows(r.prices))
      .catch(() => live && setRows(null));
    return () => (live = false);
  }, [productId]);
  if (!rows?.length) return null;
  return (
    <p className="ach-hint">
      <ClipboardCheckIcon size={14} />
      <span>
        În Achiziții: {rows.length === 1 ? 'un preț' : rows.length + ' prețuri'} de la alți producători (
        {[...new Set(rows.map((r) => r.supplierName))].join(', ')}). Dacă îl cumpărăm, alege „Cumpărat” și
        preia prețul în „Achiziția”.{' '}
        <button
          type="button"
          className="ach-link"
          onClick={() => focusTo(go, 'ach-products', { id: rows[0].procurementProductId })}
        >
          Vezi în Achiziții
        </button>
      </span>
    </p>
  );
}

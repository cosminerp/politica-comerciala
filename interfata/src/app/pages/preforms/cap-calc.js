import { jarCapCostBreakdown } from '../../engine/pricing';
import { LINK, cur, explainInbound, fxRow, nf } from '../../lib/calc-explain';

// 2.24.0 · Capacele de borcan: din ce se compun bucățile pe palet, transportul pe bucată și costul complet, cu
// legături spre căsuțele din tabel (prețul de achiziție, moneda) și din fișa „Baxare și transport”.

/**
 * Legăturile unui capac. `openCap(id, eticheta)` deschide fișa capacului cu câmpul evidențiat; `onPrice(id)`
 * evidențiază prețul de achiziție din tabel.
 */
export function capLinks(cap, openCap, onPrice) {
  let f = (label, field) => LINK.run(label, () => openCap(cap.id, field));
  return {
    mode: f('Baxare și transport · condiția transportului', 'Transport până la Focșani'),
    freight: f('Baxare și transport · costul transportului', 'Costul transportului pentru capace'),
    units: f('Baxare și transport · bucăți / cutie', 'Capacitate cutie'),
    boxes: f('Baxare și transport · cutii / palet', 'Cutii pe palet'),
    pallets: f('Baxare și transport · paleți livrați', 'Paleți în această livrare'),
    price: LINK.run('Achiziție / bucată · tabelul capacelor', () => onPrice(cap.id)),
  };
}

export function explainCapPallet(cap, links) {
  return {
    title: 'Bucăți / palet · ' + cap.name,
    subtitle: 'Capace de borcane · baxarea la furnizor',
    value: nf((cap.unitsPerBox || 0) * (cap.boxesPerPallet || 0), 0) + ' buc / palet',
    formula: 'Bucăți / palet = bucăți / cutie × cutii / palet',
    rows: [
      { label: 'Bucăți / cutie', value: nf(cap.unitsPerBox, 0), links: [links.units] },
      { label: 'Cutii / palet', value: nf(cap.boxesPerPallet, 0), links: [links.boxes] },
    ],
  };
}

export function explainCapTransport(state, cap, links) {
  return {
    title: 'Transport / bucată · ' + cap.name,
    subtitle: 'Capace de borcane · până la Focșani, fără TVA',
    ...explainInbound(state, cap, links),
  };
}

export function explainCapTotal(state, cap, links) {
  let b = null,
    error = '';
  try {
    b = jarCapCostBreakdown(state, cap.id);
  } catch (e) {
    error = e.message;
  }
  let inbound = explainInbound(state, cap, links),
    eur = cap.currency === 'EUR',
    missing = [...inbound.missing];
  error &&
    !missing.some((m) => m.label === error) &&
    missing.push({
      label: error,
      link: /curs/i.test(error) ? LINK.fx() : /achiziție/i.test(error) ? links.price : links.mode,
    });
  return {
    title: 'Cost complet / bucată · ' + cap.name,
    subtitle: 'Capace de borcane · la Focșani, fără TVA · se preia în prețul borcanelor asociate',
    value: b ? nf(b.total, 6) + ' lei / buc' : null,
    formula:
      'Cost complet = achiziție' + (eur ? ' (€ × curs)' : '') + ' + transport până la Focșani / bucată',
    rows: [
      {
        label: 'Achiziție / bucată',
        value: b ? nf(b.acquisition, 6) + ' lei' : null,
        detail:
          cap.unitPrice == null
            ? 'prețul de achiziție de completat'
            : nf(cap.unitPrice, 4) + ' ' + cur(cap.currency) + ' / buc' + (eur ? ' × curs' : ''),
        links: [links.price],
      },
      fxRow(state, eur),
      {
        label: 'Transport / bucată',
        value: b ? nf(b.transport, 6) + ' lei' : null,
        detail: inbound.formula,
        links: [links.mode, links.freight],
      },
    ],
    missing,
  };
}

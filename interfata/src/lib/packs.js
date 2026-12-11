// Ambalajele din comenzi („21 de cutii”), livrarea și zilele săptămânii — aceleași texte ca pe server (ach_core.php / ach_orders.php).

var PLURAL = {
  cutie: 'cutii',
  octabină: 'octabine',
  octabina: 'octabine',
  sac: 'saci',
  palet: 'paleți',
  bax: 'baxuri',
  rolă: 'role',
  rola: 'role',
  bidon: 'bidoane',
  butoi: 'butoaie',
  container: 'containere',
  ladă: 'lăzi',
  set: 'seturi',
  flacon: 'flacoane',
  cartuș: 'cartușe',
  pachet: 'pachete',
  colet: 'colete',
  ambalaj: 'ambalaje',
  big: 'big bag-uri',
  bigbag: 'big bag-uri',
};

export var TRANSPORT = {
  furnizor: 'Livrare de către furnizor',
  electric: 'Ridicare cu transportul ELECTRIC',
  transportator: 'Transportator contractat',
};

/** Primul cuvânt din „Ambalaj” (cutie, octabină, sac…). */
export function packNoun(name) {
  let w = String(name || '')
    .trim()
    .split(/[\s,(]+/)[0]
    .toLocaleLowerCase('ro');
  // „500 buc/cutie” sau un nume fără litere: „ambalaj” (ca pe server).
  return w && /^\p{L}+$/u.test(w) ? w : 'ambalaj';
}

export var packPlural = (name) => PLURAL[packNoun(name)] || packNoun(name);

/** „1 cutie”, „5 cutii”, „21 de cutii”. */
export function packCount(n, name, fmt = (v) => String(v)) {
  let noun = packNoun(name),
    int = Math.abs(n - Math.round(n)) < 1e-9,
    k = Math.round(n),
    de = int && (k % 100 >= 20 || (k % 100 === 0 && k > 0));
  return fmt(n) + (de ? ' de ' : ' ') + (int && k === 1 ? noun : PLURAL[noun] || noun);
}

var DAYS = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
/** „luni, 12.10.2026”. */
export function weekdayDate(d) {
  if (!d) return '—';
  let x = new Date(d.slice(0, 10) + 'T12:00:00');
  return DAYS[x.getDay()] + ', ' + x.toLocaleDateString('ro-RO');
}
export var weekday = (d) => (d ? DAYS[new Date(d.slice(0, 10) + 'T12:00:00').getDay()] : '');

/** Totalul ambalajelor din linii: „52 de cutii” sau „50 de cutii + 2 saci”. */
export function packsTotal(lines, fmt) {
  let sum = {};
  for (let l of lines) {
    let n = Number(l.packs);
    if (n > 0) sum[l.packName || 'ambalaj'] = (sum[l.packName || 'ambalaj'] || 0) + n;
  }
  let keys = Object.keys(sum);
  return keys.length ? keys.map((k) => packCount(sum[k], k, fmt)).join(' + ') : null;
}

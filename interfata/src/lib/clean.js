// Corectura datelor introduse: aceleași reguli ca pe server (electric-private/server/lib/clean.php).
// typing(kind, v) se aplică la fiecare tastă (doar elimină / înlocuiește caractere, fără să mute textul),
// finish(kind, v) la ieșirea din câmp: { value, error, warn }.
import PLACES from './ro-places.json';

var MAP = {
  ş: 'ș',
  Ş: 'Ș',
  ţ: 'ț',
  Ţ: 'Ț',
  ã: 'ă',
  Ã: 'Ă',
  ǎ: 'ă',
  Ǎ: 'Ă',
  '\u2019': "'",
  '\u2018': "'",
  '\u02bc': "'",
};
var MAP_RE = /[şŞţŢãÃǎǍ\u2019\u2018\u02bc]/g;
var INVISIBLE = /[\u00AD\u200B-\u200D\u2060\uFEFF\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
var SPACES = /[\t\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;

export function fold(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Spații, caractere invizibile, diacritice corecte (ș, ț cu virgulă; ă în loc de ã). */
export function cleanText(s, multiline) {
  s = String(s == null ? '' : s)
    .normalize('NFC')
    .replace(/\r\n?|\u2028|\u2029/g, '\n')
    .replace(MAP_RE, (c) => MAP[c])
    .replace(INVISIBLE, '')
    .replace(SPACES, ' ');
  if (!multiline) return s.replace(/\n/g, ' ').replace(/ {2,}/g, ' ').trim();
  return s
    .split('\n')
    .map((l) => l.replace(/ {2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Punctuația: fără spațiu înainte de virgulă / punct, cu spațiu după virgulă. */
export function fixPunct(s) {
  return s
    .replace(/ +([,;])(?=\S)/g, '$1 ')
    .replace(/ +([,;:!?%)\]])/g, '$1')
    .replace(/ +\.(?=\s|$)/g, '.')
    .replace(/([([]) +/g, '$1')
    .replace(/([,;])(?=\p{L})/gu, '$1 ')
    .replace(/(\p{Ll}{2,})\.(?=\p{Lu}\p{Ll})/gu, '$1. ')
    .replace(/ {2,}/g, ' ')
    .trim();
}

var upFirst = (w) => (w ? w.charAt(0).toLocaleUpperCase('ro') + w.slice(1) : w);
var title = (w) => (w ? w.charAt(0).toLocaleUpperCase('ro') + w.slice(1).toLocaleLowerCase('ro') : w);

/** Scris neglijent: totul cu litere mici sau totul cu majuscule (atunci se corectează și literele mari). */
function careless(s) {
  let l = s.replace(/[^\p{L}]/gu, '');
  return l.length > 1 && (l === l.toLocaleLowerCase('ro') || l === l.toLocaleUpperCase('ro'));
}

var SMALL = new Set([
  'de',
  'din',
  'lui',
  'cel',
  'la',
  'pe',
  'sub',
  'cu',
  'și',
  'si',
  'a',
  'al',
  'ale',
  'în',
  'in',
  'fără',
]);
var ABBR = new Set(['nr.', 'bl.', 'sc.', 'et.', 'ap.', 'jud.', 'com.', 'sat.']);

/** Un cuvânt: inițiala mare; „16A”, „A1” rămân neschimbate; „Drobeta-Turnu” pe părți, „B-dul” întreg. */
function titleWord(w, force) {
  if (/\d/.test(w)) return w;
  let parts = w.split('-');
  if (parts.length > 1 && parts.every((p) => p.length > 1))
    return parts.map((p) => (force ? title(p) : upFirst(p))).join('-');
  return force ? title(w) : upFirst(w);
}

/** Cuvinte cu inițială mare; cuvintele de legătură și prescurtările rămân mici (în afară de primul cuvânt). */
function titleWords(s, small, force) {
  return s
    .split(' ')
    .map((w, i) => {
      let lw = w.toLocaleLowerCase('ro');
      if (i > 0 && small && (small.has(lw) || ABBR.has(lw))) return lw;
      return titleWord(w, force);
    })
    .join(' ');
}

// ——— Tipuri de câmpuri ———————————————————————————————————————————————————————————————————————

var ALLOW = {
  person: /[^\p{L}\p{M} '.-]/gu,
  company: /[^\p{L}\p{M}\p{N} &.,'"„”“()/+!-]/gu,
  street: /[^\p{L}\p{M}\p{N} .,'"„”“()/+\u2013-]/gu,
  city: /[^\p{L}\p{M}\p{N} .'-]/gu,
  country: /[^\p{L}\p{M} .'-]/gu,
  product: /[@#$^=_{}[\]<>|\\~`]/g,
};

/** Cifrele în localitate: doar la început („23 August”, „1 Decembrie”) sau după „Sector”. */
function cityDigits(v) {
  if (/sector/i.test(v)) return v;
  let i = v.search(/\p{L}/u);
  return i < 0 ? v : v.slice(0, i) + v.slice(i).replace(/\p{N}/gu, '');
}

var TEXT_KINDS = new Set([
  'text',
  'notes',
  'search',
  'product',
  'person',
  'company',
  'street',
  'city',
  'country',
]);

/** La fiecare tastă: doar caracterele permise, fără spații duble sau la început. */
export function typing(kind, v, o = {}) {
  if (kind === 'raw' || v == null) return v;
  v = String(v);
  if (kind !== 'notes') v = v.replace(/\r\n?|\n/g, ' ');
  v = v
    .replace(MAP_RE, (c) => MAP[c])
    .replace(INVISIBLE, '')
    .replace(SPACES, ' ');
  if (TEXT_KINDS.has(kind)) {
    if (ALLOW[kind]) v = v.replace(ALLOW[kind], '');
    if (kind === 'city') v = cityDigits(v);
    v =
      kind === 'notes'
        ? v.replace(/^[ ]+/, '').replace(/ {2,}/g, ' ')
        : v.replace(/^ +/, '').replace(/ {2,}/g, ' ');
    return v;
  }
  switch (kind) {
    case 'postal':
      return v.replace(/\D/g, '').slice(0, 6);
    case 'integer':
      return (o.signed && /^\s*-/.test(v) ? '-' : '') + v.replace(/\D/g, '');
    case 'decimal': {
      let neg = o.signed && /^\s*-/.test(v);
      v = v.replace(/\./g, ',').replace(/[^\d,]/g, '');
      let i = v.indexOf(',');
      if (i >= 0) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/,/g, '');
      return (neg ? '-' : '') + v;
    }
    case 'phone':
      return v
        .replace(/[^\d+ ()./,;intero-]|(?!^)\+/gi, '')
        .replace(/^ +/, '')
        .replace(/ {2,}/g, ' ');
    case 'email':
      return fold(v).replace(/[^a-z0-9.!#$%&'*+/=?^_`{|}~@,-]/g, '');
    case 'emails':
      return fold(v)
        .replace(/[^a-z0-9.!#$%&'*+/=?^_`{|}~@,; -]/g, '')
        .replace(/^[ ,;]+/, '')
        .replace(/ {2,}/g, ' ');
    case 'url':
    case 'host':
      return fold(v).replace(/[^a-z0-9.:/?#&=%_~+-]/g, '');
    case 'cui': {
      let up = v.toUpperCase().replace(/[^A-Z\d]/g, ''),
        pre = up.startsWith('RO') ? 'RO' : up.startsWith('R') ? 'R' : '';
      return pre + up.slice(pre.length).replace(/\D/g, '');
    }
    case 'vat':
      return fold(v)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
    case 'regcom':
      return fold(v)
        .toUpperCase()
        .replace(/[^A-Z0-9/.]/g, '');
    case 'code':
      return fold(v)
        .toUpperCase()
        .replace(/[^A-Z0-9 ./_+#-]/g, '')
        .replace(/^ +/, '')
        .replace(/ {2,}/g, ' ');
    case 'prefix':
      return fold(v)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 12);
    case 'username':
      return fold(v)
        .replace(/ /g, '.')
        .replace(/[^a-z0-9._@-]/g, '');
    case 'login':
      return v.replace(/\s/g, '');
    default:
      return v.replace(/^ +/, '').replace(/ {2,}/g, ' ');
  }
}

// ——— La ieșirea din câmp ——————————————————————————————————————————————————————————————————————

var out = (value, error, warn) => ({ value, error: error || null, warn: warn || null });

export function cuiValid(digits) {
  if (!/^[1-9]\d{1,9}$/.test(digits)) return false;
  let body = digits.slice(0, -1).padStart(9, '0'),
    key = '753217532',
    sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(body[i]) * Number(key[i]);
  let c = (sum * 10) % 11;
  return (c === 10 ? 0 : c) === Number(digits.slice(-1));
}

function phoneOne(p) {
  let ext = '',
    m = p.match(/\s*(?:int\.?|interior)\s*(\d{1,5})\s*$/i);
  if (m) {
    ext = ' int. ' + m[1];
    p = p.slice(0, m.index);
  }
  p = p.replace(/\(\s*0\s*\)/, '');
  let plus = /^\s*(\+|00)/.test(p),
    d = p.replace(/\D/g, '');
  if (/^\s*00/.test(p)) d = d.slice(2);
  let nat = null,
    intl = false;
  if (plus) {
    if (d.startsWith('40')) [nat, intl] = ['0' + d.slice(2), true];
    else if (d.length >= 8 && d.length <= 15) return { value: '+' + d + ext };
    else return { error: 'Numărul internațional are 8–15 cifre după +.' };
  } else if (d.startsWith('40') && d.length === 11) [nat, intl] = ['0' + d.slice(2), true];
  else nat = d;
  if (nat.length !== 10 || nat[0] !== '0')
    return { error: 'Telefonul are 10 cifre (ex. 0722 123 456) sau începe cu + pentru alte țări.' };
  let f = /^0[23]1/.test(nat)
    ? nat.slice(0, 3) + ' ' + nat.slice(3, 6) + ' ' + nat.slice(6)
    : nat.slice(0, 4) + ' ' + nat.slice(4, 7) + ' ' + nat.slice(7);
  return { value: (intl ? '+40 ' + f.slice(1) : f) + ext };
}

export function emailFix(e) {
  e = fold(cleanText(e))
    .replace(/\s/g, '')
    .replace(/,/g, '.')
    .replace(/[^a-z0-9.!#$%&'*+/=?^_`{|}~@-]/g, '')
    .replace(/@{2,}/g, '@')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .replace(/\.con$/, '.com')
    .replace(/\.(?=@)/g, '')
    .replace(/@\./g, '@');
  return e;
}

export var EMAIL_RE =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;

function placeFix(s) {
  let k = fold(s)
    .replace(/[\s-]+/g, ' ')
    .trim();
  return PLACES.cities[k] || null;
}

/** Numărul ca text în format românesc: virgulă zecimală, fără separator de mii. */
export function decimalText(s, signed, integer) {
  s = String(s || '').replace(/\s/g, '');
  let neg = signed && s.startsWith('-');
  let hasDot = s.includes('.'),
    hasComma = s.includes(',');
  if (hasDot && hasComma) {
    let dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',';
    s = s.split(dec === '.' ? ',' : '.').join('');
    if (dec === '.') s = s.replace('.', ',');
  } else if (hasDot)
    s = (s.match(/\./g) || []).length > 1 || integer ? s.replace(/\./g, '') : s.replace('.', ',');
  s = s.replace(/[^\d,]/g, '');
  let i = s.indexOf(',');
  if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/,/g, '');
  if (integer) s = s.split(',')[0];
  s = s
    .replace(/^0+(?=\d)/, '')
    .replace(/^,/, '0,')
    .replace(/,$/, '');
  return s === '' ? '' : (neg ? '-' : '') + s;
}

export function finish(kind, v, o = {}) {
  if (kind === 'raw' || v == null) return out(v);
  v = String(v);
  switch (kind) {
    case 'notes':
      return out(cleanText(v, true).split('\n').map(fixPunct).join('\n'));
    case 'search':
      return out(cleanText(v));
    case 'text':
      return out(fixPunct(cleanText(v)));
    case 'product': {
      v = fixPunct(cleanText(v).replace(ALLOW.product, '')).replace(/(\d)\s*[xX*×]\s*(?=\d)/g, '$1×');
      return out(upFirst(v));
    }
    case 'person': {
      v = cleanText(v)
        .replace(ALLOW.person, '')
        .replace(/\s*-\s*/g, '-')
        .replace(/-{2,}/g, '-')
        .replace(/\.{2,}/g, '.')
        .replace(/'{2,}/g, "'")
        .replace(/\.(?=\p{L})/gu, '. ')
        .replace(/ {2,}/g, ' ')
        .replace(/^[-'. ]+|[-' ]+$/g, '');
      v = titleWords(v, null, careless(v));
      let letters = v.replace(/[^\p{L}]/gu, '').length;
      return out(v, v && letters < 2 ? 'Numele trebuie să aibă cel puțin două litere.' : null);
    }
    case 'company': {
      v = fixPunct(cleanText(v).replace(ALLOW.company, ''));
      if (careless(v) && v === v.toLocaleLowerCase('ro')) v = titleWords(v, SMALL, true);
      v = upFirst(companyForm(v));
      return out(v, v && !/\p{L}/u.test(v) ? 'Denumirea trebuie să conțină litere.' : null);
    }
    case 'street': {
      v = cleanText(v).replace(ALLOW.street, '');
      let lazy = careless(v);
      v = v
        .replace(/^[Ss][Tt][Rr](?:\.|\s)\s*/, 'Str. ')
        .replace(
          /(^|[\s,(])([Nn][Rr]|[Bb][Ll]|[Ss][Cc]|[Ee][Tt]|[Aa][Pp])(?:\.\s*|\s+|(?=\p{N}))(?=\p{N}|\p{L}\p{N}|\p{L}(?!\p{L}))/gu,
          (m, a, b) => a + b.toLowerCase() + '. ',
        )
        .replace(
          /(^|[\s,(])(bl|sc)\. ([a-z])(?=\p{N}|[\s,]|$)/gu,
          (m, a, b, c) => a + b + '. ' + c.toUpperCase(),
        )
        .replace(/(\p{N})([a-z])(?!\p{L})/gu, (m, a, b) => a + b.toUpperCase())
        .replace(/\s*\/\s*/g, '/');
      v = fixPunct(v);
      if (lazy) v = titleWords(v, SMALL, true);
      v = upFirst(v);
      return out(v, v && !/\p{L}/u.test(v) ? 'Adresa trebuie să conțină numele străzii.' : null);
    }
    case 'city': {
      v = cityDigits(cleanText(v));
      v = v
        .replace(ALLOW.city, '')
        .replace(/\s*-\s*/g, '-')
        .replace(/ {2,}/g, ' ')
        .trim();
      let sec = v.match(/^(.*?)[\s,]*sector\s*(\d)$/i);
      let base = sec ? sec[1] || 'București' : v;
      let known = placeFix(base);
      base = known || (careless(base) ? titleWords(base, SMALL, true) : upFirst(base));
      v = sec ? base + ', Sector ' + sec[2] : base;
      let letters = v.replace(/[^\p{L}]/gu, '').length;
      return out(v, v && letters < 2 ? 'Localitatea trebuie să aibă cel puțin două litere.' : null);
    }
    case 'country': {
      v = cleanText(v).replace(ALLOW.country, '');
      let k = fold(v).replace(/\s+/g, ' ').trim();
      return out(PLACES.countries[k] || (careless(v) ? titleWords(v, SMALL, true) : upFirst(v)));
    }
    case 'postal':
      v = v.replace(/\D/g, '');
      return out(v, v && v.length !== 6 ? 'Codul poștal are 6 cifre.' : null);
    case 'cui': {
      v = v.toUpperCase().replace(/[^RO\d]/g, '');
      let ro = v.startsWith('RO'),
        d = v.replace(/\D/g, '');
      v = (ro ? 'RO' : '') + d;
      if (!v) return out('');
      return out(
        v,
        cuiValid(d) ? null : 'CUI invalid: verificați cifrele (cifra de control nu se potrivește).',
      );
    }
    case 'vat': {
      v = fold(v)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
      if (!v) return out('');
      if (/^RO\d/.test(v) || /^\d+$/.test(v)) return finish('cui', v);
      return out(
        v,
        /^[A-Z]{2}[A-Z0-9]{2,13}$/.test(v) ? null : 'Codul de TVA începe cu codul țării (ex. DE123456789).',
      );
    }
    case 'regcom': {
      v = fold(v)
        .toUpperCase()
        .replace(/[^A-Z0-9/.]/g, '');
      if (!v) return out('');
      let ok = /^[JFC]\d{1,2}\/\d{1,8}\/(\d{2}|\d{4})$/.test(v) || /^(ROONRC\.)?[JFC]\d{13}$/.test(v);
      return out(v, ok ? null : 'Nr. Reg. Com. are forma J39/123/1991 sau J1991000123395.');
    }
    case 'phone': {
      let parts = cleanText(v)
          .split(/[,;]|\s\/\s|\ssau\s/i)
          .map((p) => p.trim())
          .filter(Boolean),
        res = [];
      for (let p of parts) {
        let r = phoneOne(p);
        if (r.error) return out(cleanText(v), r.error);
        res.push(r.value);
      }
      return out(res.join(', '));
    }
    case 'email': {
      v = emailFix(v);
      return out(v, v && !EMAIL_RE.test(v) ? 'Adresa de e-mail nu este completă (ex. nume@firma.ro).' : null);
    }
    case 'emails': {
      let list = fold(v)
        .split(/[\s,;]+/)
        .map(emailFix)
        .filter(Boolean);
      let bad = list.find((e) => !EMAIL_RE.test(e));
      return out(list.join(', '), bad ? 'Adresă de e-mail greșită: ' + bad : null);
    }
    case 'url': {
      v = fold(cleanText(v)).replace(/\s/g, '').replace(/\/+$/, '');
      let ok = !v || /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/.test(v);
      return out(v, ok ? null : 'Adresa site-ului nu este completă (ex. www.firma.ro).');
    }
    case 'host':
      return out(fold(cleanText(v)).replace(/\s/g, ''));
    case 'code':
      return out(
        fold(cleanText(v))
          .toUpperCase()
          .replace(/[^A-Z0-9 ./_+#-]/g, '')
          .replace(/\s*([-/])\s*/g, '$1')
          .trim(),
      );
    case 'prefix':
      return out(
        fold(v)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 12),
      );
    case 'username':
      return out(
        fold(cleanText(v))
          .replace(/ /g, '.')
          .replace(/[^a-z0-9._@-]/g, ''),
      );
    case 'login':
      return out(v.replace(/\s/g, ''));
    case 'integer':
      return out(decimalText(v, o.signed, true));
    case 'decimal': {
      let t = decimalText(v, o.signed, false);
      let warn =
        o.typedDot && /^-?\d{1,3},\d{3}$/.test(t)
          ? 'Atenție: ' +
            t +
            ' = ' +
            t.replace(/0+$/, '').replace(/,$/, '') +
            '. Pentru ' +
            t.replace(',', '') +
            ' se scrie fără punct.'
          : null;
      return out(t, null, warn);
    }
    default:
      return out(cleanText(v));
  }
}

var FORMS = [
  [/(^|\s)s\.?\s?r\.?\s?l\.?\s?-?\s?d\.?$/i, 'SRL-D'],
  [/(^|\s)s\.?\s?r\.?\s?l\.?$/i, 'SRL'],
  [/(^|\s)s\.?\s?a\.?$/i, 'SA'],
  [/(^|\s)p\.?\s?f\.?\s?a\.?$/i, 'PFA'],
  [/(^|\s)i\.\s?i\.?$|(^|\s)ii$/i, 'II'],
  [/(^|\s)i\.\s?f\.?$|(^|\s)if$/i, 'IF'],
  [/(^|\s)s\.?\s?n\.?\s?c\.?$/i, 'SNC'],
  [/(^|\s)s\.?\s?c\.?\s?s\.?$/i, 'SCS'],
  [/(^|\s)gmbh$/i, 'GmbH'],
  [/(^|\s)ltd\.?$/i, 'Ltd'],
  [/(^|\s)llc$/i, 'LLC'],
  [/(^|\s)kft\.?$/i, 'Kft.'],
  [/(^|\s)s\.?\s?p\.?\s?a\.?$/i, 'S.p.A.'],
  [/(^|\s)s\.?\s?r\.?\s?o\.?$/i, 's.r.o.'],
  [/(^|\s)sp\.?\s?z\s?o\.?\s?o\.?$/i, 'sp. z o.o.'],
];

function companyForm(v) {
  for (let [re, rep] of FORMS) {
    let m = v.match(re);
    if (m) return (v.slice(0, m.index).replace(/[\s,]+$/, '') + ' ' + rep).trim();
  }
  return v;
}

// Corectura la scriere, în toată aplicația (platformă, portalul clienților, portalul furnizorilor):
// la fiecare tastă rămân doar caracterele permise în câmp (fără cifre în nume, fără litere în numere,
// fără spații duble, punctul devine virgulă la zecimale), iar la ieșirea din câmp textul se aduce la forma
// corectă (majuscule, telefon, CUI, e-mail etc.). Ce nu se poate corecta se arată sub câmp; serverul aplică
// aceleași reguli (clean.php), deci nimic greșit nu ajunge în baza de date.
//
// Tipul câmpului: data-kind="…" pe input; altfel din type / inputMode / eticheta câmpului.
import { typing, finish, decimalText } from './clean.js';
import './input-guard.css';

var SKIP = new Set([
  'password',
  'checkbox',
  'radio',
  'file',
  'date',
  'datetime-local',
  'time',
  'month',
  'week',
  'color',
  'range',
  'hidden',
  'submit',
  'button',
  'reset',
  'image',
  'number',
]);

// Ordinea contează: primele reguli sunt cele mai precise.
var LABELS = [
  [/parol|cheie api|cod de activare|formul|model ai/i, 'raw'],
  [/e-?mail|către|copie \(/i, 'email'],
  [/telefon/i, 'phone'],
  [/^cui\b|cod fiscal|cod de tva/i, 'cui'],
  [/reg\.?\s*com/i, 'regcom'],
  [/cod poștal|codul poștal/i, 'postal'],
  [/localitat/i, 'city'],
  [/^țara|^tara/i, 'country'],
  [/stradă|strada|adres/i, 'street'],
  [
    /persoan[aă] de contact|nume și prenume|^nume\b|numele dumneavoastră|confirmat de|în atenția|numele administratorului|· numele/i,
    'person',
  ],
  [/^site\b/i, 'url'],
  [/server smtp/i, 'host'],
  [/^utilizator/i, 'login'],
  [
    /^cod\b|cod intern|cod winmentor|cod la furnizor|cod furnizor|cod în politica|^lot\b|^număr \(|^serie|^standard|prefix/i,
    'code',
  ],
];
var INT_LABEL =
  /^(bucăți|buc(?!\p{L})|cavități|stații|an fabricație|zile|număr de|paleți|cutii|tăvițe|octabine|produse finite|capacitate palet|lot de producție|durata de viață|zecimale|rândul|termen de)/iu;
var INT_UNIT = /^(buc|cutii|paleți|tăvițe|octabine|seturi|set|role|rolă|saci|bax|zile)(?!\p{L})/iu;

function labelOf(el) {
  let a = el.getAttribute('aria-label');
  if (a) return a.trim();
  let box = el.closest('.field, .p-field, .s-field, label');
  let span = box && box.querySelector('span');
  return ((span && span.textContent) || el.placeholder || '').trim();
}

function unitOf(el) {
  let w = el.closest('.number-with-unit');
  let s = w && w.querySelector('span');
  return (s && s.textContent) || '';
}

export function kindOf(el) {
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') || el.readOnly || el.disabled) return null;
  let k = el.getAttribute('data-kind');
  if (k) return k;
  let lab = labelOf(el);
  if (LABELS[0][0].test(lab)) return 'raw';
  if (el.tagName === 'TEXTAREA') return 'notes';
  let t = (el.getAttribute('type') || 'text').toLowerCase();
  if (SKIP.has(t)) return null;
  if (t === 'email') return el.multiple ? 'emails' : 'email';
  if (t === 'tel') return 'phone';
  if (t === 'url') return 'url';
  if (t === 'search') return 'search';
  if (/cod poștal|codul poștal/i.test(lab)) return 'postal';
  if (el.inputMode === 'numeric') return 'integer';
  if (el.inputMode === 'decimal')
    return INT_LABEL.test(lab) || INT_UNIT.test(unitOf(el)) ? 'integer' : 'decimal';
  if (/^caut/i.test(el.placeholder || '') || /^caut/i.test(lab)) return 'search';
  for (let [re, kind] of LABELS) if (re.test(lab)) return kind;
  return 'text';
}

var opts = (el) => ({ signed: el.getAttribute('data-signed') === '1' });

function setValue(el, v) {
  let proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
}

var firing = false;
function fire(el) {
  firing = true;
  try {
    el.dispatchEvent(new Event('input', { bubbles: true }));
  } finally {
    firing = false;
  }
}

function caretOf(el) {
  try {
    return el.selectionStart;
  } catch {
    return null;
  }
}

function boxOf(el) {
  return el.closest('.field, .p-field, .s-field, label.ach-field');
}

function clearMsg(el) {
  if (!el.hasAttribute('data-ig-invalid') && !el.hasAttribute('data-ig-warn')) return;
  el.removeAttribute('data-ig-invalid');
  el.removeAttribute('data-ig-warn');
  el.removeAttribute('aria-invalid');
  let box = boxOf(el);
  if (box) {
    box.classList.remove('ig-err', 'ig-warn');
    box.removeAttribute('data-ig-msg');
  }
}

function showMsg(el, err, warn) {
  clearMsg(el);
  let msg = err || warn;
  if (!msg) return;
  el.setAttribute(err ? 'data-ig-invalid' : 'data-ig-warn', '');
  if (err) el.setAttribute('aria-invalid', 'true');
  let box = boxOf(el);
  if (box) {
    box.classList.add(err ? 'ig-err' : 'ig-warn');
    box.setAttribute('data-ig-msg', msg);
  } else el.title = msg;
}

/** La fiecare tastă (sau lipire). */
function onType(el, inputType, data) {
  let kind = kindOf(el);
  if (!kind || kind === 'raw') return;
  let o = opts(el),
    v = el.value,
    at = caretOf(el),
    nv,
    caret = null;
  // Punctul tastat devine virgulă zecimală; dacă apoi vine încă un separator, punctul era de mii („1.234,56”, „1.234.567”).
  let dot = el.getAttribute('data-ig-dot') === '1';
  if (
    kind === 'decimal' &&
    dot &&
    (data === ',' || data === '.') &&
    at != null &&
    (v.match(/[.,]/g) || []).length > 1
  ) {
    let typed = at - 1,
      first = v.search(/,/);
    if (first >= 0 && first !== typed) {
      v = v.slice(0, first) + v.slice(first + 1);
      at -= first < at ? 1 : 0;
      if (data === '.') {
        // „1.234.” → al doilea punct e tot de mii: rămâne fără zecimale.
        v = v.slice(0, at - 1) + v.slice(at);
        at -= 1;
      } else el.removeAttribute('data-ig-dot');
    }
  }
  // Ținem minte doar punctul care a devenit separatorul zecimal (nu unul tastat după virgulă).
  if (
    kind === 'decimal' &&
    ((data === '.' && at != null && !/[.,]/.test(v.slice(0, at - 1) + v.slice(at))) ||
      (inputType === 'insertFromPaste' && /\./.test(v)))
  )
    el.setAttribute('data-ig-dot', '1');
  if (
    (inputType === 'insertFromPaste' || inputType === 'insertFromDrop') &&
    (kind === 'decimal' || kind === 'integer')
  ) {
    nv = decimalText(v, o.signed, kind === 'integer');
  } else {
    nv = typing(kind, v, o);
    if (at != null) caret = typing(kind, v.slice(0, at), o).length;
  }
  if (nv !== el.value) {
    setValue(el, nv);
    if (caret != null) {
      try {
        el.setSelectionRange(caret, caret);
      } catch {
        /* câmpurile email nu au cursor */
      }
    }
  }
  clearMsg(el);
}

/** La ieșirea din câmp (sau Enter): forma corectă + mesajul pentru ce nu se poate corecta. */
export function finishField(el) {
  let kind = kindOf(el);
  if (!kind || kind === 'raw') return null;
  let r = finish(kind, el.value, { ...opts(el), typedDot: el.getAttribute('data-ig-dot') === '1' });
  el.removeAttribute('data-ig-dot');
  if (r.value !== el.value) {
    setValue(el, r.value);
    fire(el);
  }
  showMsg(el, r.error, r.warn);
  return r;
}

var installed = false;
export function installInputGuard(root = document) {
  if (installed) return;
  installed = true;
  root.addEventListener(
    'input',
    (e) => {
      if (firing) return;
      let el = e.target;
      // Tastaturile Android compun cuvântul: corectura vine la sfârșitul compunerii.
      if (e.isComposing || String(e.inputType || '').startsWith('insertComposition')) return;
      onType(el, e.inputType, e.data);
    },
    true,
  );
  root.addEventListener(
    'compositionend',
    (e) => {
      let el = e.target;
      setTimeout(() => {
        if (el.isConnected && document.activeElement === el) {
          let before = el.value;
          onType(el, 'insertText', null);
          if (el.value !== before) fire(el);
        }
      }, 0);
    },
    true,
  );
  root.addEventListener('focusout', (e) => finishField(e.target), true);
  root.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.isComposing) finishField(e.target);
    },
    true,
  );
}

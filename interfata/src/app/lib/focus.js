import * as React from 'react';

// Salt între pagini la un element anume (ex. din Cheltuieli la produsul care folosește o materie primă și invers).
// Ținta se păstrează până o preia pagina deschisă; dacă pagina e deja deschisă, primește evenimentul imediat.

var pending = null,
  // 2.24.0: navigarea aplicației (o setează App), pentru salturile din componentele fără `go`.
  navigator = null;

export function setNavigator(fn) {
  navigator = fn;
}

export function focusTo(go, page, target) {
  pending = { page, ...target, at: Date.now() };
  // null = fără navigare (pagina e deja deschisă); nedat = navigarea aplicației
  (go === undefined ? navigator : go)?.(page);
  window.dispatchEvent(new CustomEvent('electric-focus', { detail: pending }));
  // 2.24.0: câmpul exact, oriunde în pagina deschisă (după eticheta lui sau după un selector), după ce pagina și
  // fila cerută s-au afișat.
  target?.fieldLabel
    ? flashLabel(target.fieldLabel, target.scope ?? null, 550)
    : target?.selector && setTimeout(() => flash(target.selector, true), 430);
}

/** Pagina `page` preia ținta (la deschidere sau când vine un salt nou). */
export function useFocus(page, handler) {
  let ref = React.useRef(handler);
  ref.current = handler;
  React.useEffect(() => {
    let take = () => {
      if (pending?.page !== page || Date.now() - pending.at > 5000) return;
      let t = pending;
      pending = null;
      // După randare: elementele țintă există deja în pagină.
      setTimeout(() => ref.current(t), 0);
    };
    take();
    window.addEventListener('electric-focus', take);
    return () => window.removeEventListener('electric-focus', take);
  }, [page]);
}

/** Aduce în vizor și evidențiază scurt un element. */
export function flash(selector, focusInput = false) {
  setTimeout(() => {
    // 2.24.0: mai mulți selectori = în ordinea preferinței (primul găsit)
    let el = []
      .concat(selector)
      .map((x) => document.querySelector(x))
      .find(Boolean);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('focus-flash');
    setTimeout(() => el.classList.remove('focus-flash'), 2200);
    // 2.23.0: saltul la o valoare de completat pune cursorul direct în căsuța ei.
    if (focusInput) {
      let all = el.matches('input, select, textarea')
          ? [el]
          : [
              ...el.querySelectorAll(
                'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
              ),
            ],
        // întâi căsuța goală (valoarea de completat), altfel primul câmp
        input = all.find((x) => x.tagName === 'INPUT' && !x.value) || all[0];
      input && setTimeout(() => input.focus({ preventScroll: true }), 350);
    }
  }, 120);
}

/**
 * 2.24.0 · Câmpul cu eticheta dată, în fereastra deschisă (ex. „Amortizare + întreținere” în fișa utilajului): adus
 * în vizor, evidențiat, cu cursorul în căsuță.
 */
export function flashLabel(label, scope = '[role=dialog][data-state=open]', delay = 450) {
  setTimeout(() => {
    let root = (scope && [...document.querySelectorAll(scope)].pop()) || document,
      all = [...root.querySelectorAll('label.field')].filter((x) =>
        (x.querySelector(':scope > span')?.textContent || '').trim().startsWith(label),
      ),
      // întâi câmpul vizibil (aceeași etichetă poate exista și într-o filă ascunsă)
      el = all.find((x) => x.offsetParent !== null) || all[0];
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('focus-flash');
    setTimeout(() => el.classList.remove('focus-flash'), 2200);
    let input = el.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    input && setTimeout(() => input.focus({ preventScroll: true }), 350);
  }, delay);
}

/** 2.15.0: pagina anunță fila / vederea deschisă, ca meniul să marcheze submeniul activ. */
export function useSubnav(page, value) {
  React.useEffect(() => {
    value != null && window.dispatchEvent(new CustomEvent('electric-subnav', { detail: { page, value } }));
  }, [page, value]);
}

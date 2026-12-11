// Tabelele care nu încap pe ecranele mici devin carduri (ca listele din Salesforce pe mobil): fiecare rând este un
// card, fiecare celulă își arată eticheta coloanei. Fără derulare stânga–dreapta pe telefon sau tabletă.
// Pe desktop tabelele rămân tabele. Un tabel se poate exclude cu data-cards="off" (pe el sau pe un părinte).

var SMALL = '(max-width: 1024px)';
var started = false;

function cellText(th) {
  let own = th.getAttribute('aria-label') || th.getAttribute('data-label');
  if (own) return own.trim();
  // Textele din elemente separate („Preț unitar” + „Distribuitor”) se despart cu spațiu.
  let parts = [],
    walk = document.createTreeWalker(th, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/** Eticheta fiecărei coloane, din ultimul rând al antetului (cu colspan / rowspan). */
function headerLabels(table) {
  let head = table.tHead;
  if (!head || !head.rows.length) return null;
  let grid = [];
  [...head.rows].forEach((tr, r) => {
    grid[r] ||= [];
    let c = 0;
    for (let th of tr.cells) {
      while (grid[r][c] !== undefined) c++;
      let text = cellText(th);
      for (let j = 0; j < (th.rowSpan || 1); j++)
        for (let i = 0; i < (th.colSpan || 1); i++) (grid[r + j] ||= [])[c + i] = text;
      c += th.colSpan || 1;
    }
  });
  let last = grid[grid.length - 1] || [];
  return last.map((t, i) => t || grid.find((row) => row[i])?.[i] || '');
}

var onlyCheck = (td) =>
  !td.textContent.trim() &&
  td.querySelectorAll('input[type=checkbox],[role=checkbox]').length === 1 &&
  !td.querySelector('input:not([type=checkbox]),select,textarea');
var onlyActions = (td) =>
  td.querySelector('button,a') &&
  !td.querySelector('input,select,textarea') &&
  [...td.children].every(
    (x) => /^(BUTTON|A|DIV|SPAN)$/.test(x.tagName) && (x.matches('button,a') || x.querySelector('button,a')),
  );

function labelRows(table, labels) {
  let cols = labels.length;
  for (let body of [...table.tBodies, ...(table.tFoot ? [table.tFoot] : [])])
    for (let tr of body.rows) {
      let c = 0,
        cells = [...tr.cells],
        primary = false;
      // Rând pe toată lățimea (titlu de grup, detalii deschise): fără chenar de card.
      tr.toggleAttribute(
        'data-row-full',
        cells.length === 1 && (cells[0].colSpan || 1) >= Math.max(2, cols - 1),
      );
      for (let td of cells) {
        let span = td.colSpan || 1,
          l = span > 1 ? '' : labels[c] || '',
          kind = onlyCheck(td)
            ? 'check'
            : !primary && td.textContent.trim()
              ? 'primary'
              : onlyActions(td)
                ? 'actions'
                : '';
        kind === 'primary' && (primary = true);
        if ((td.getAttribute('data-label') || '') !== l)
          l ? td.setAttribute('data-label', l) : td.removeAttribute('data-label');
        if ((td.getAttribute('data-cell') || '') !== kind)
          kind ? td.setAttribute('data-cell', kind) : td.removeAttribute('data-cell');
        c += span;
      }
    }
}

function process(small) {
  let vw = document.documentElement.clientWidth;
  for (let table of document.querySelectorAll('table')) {
    if (table.closest('[data-cards="off"]')) continue;
    let on = table.getAttribute('data-cards') === 'on';
    if (!small) {
      on && table.removeAttribute('data-cards');
      continue;
    }
    if (!on) {
      let box = table.parentElement;
      if (!box || !table.offsetParent) continue;
      let avail = Math.min(box.clientWidth || vw, vw);
      // Și tabelele care încap la limită, dar cu coloane strivite (mai mult de 4 coloane pe telefon).
      let cols = table.tHead?.rows[table.tHead.rows.length - 1]?.cells.length || 0;
      let over = table.scrollWidth > avail + 1 || box.scrollWidth > box.clientWidth + 1;
      if (!over && !(vw < 600 && cols > 4)) continue;
      table.setAttribute('data-cards', 'on');
    }
    let labels = headerLabels(table);
    labels && labelRows(table, labels);
  }
}

export function installResponsiveTables() {
  if (started || typeof window === 'undefined' || !window.matchMedia) return;
  started = true;
  let mq = window.matchMedia(SMALL),
    raf = 0,
    run = () => {
      raf = 0;
      process(mq.matches);
    },
    later = () => (raf ||= requestAnimationFrame(run));
  // Și la schimbări de clasă / stil (un tabel ascuns devine vizibil, ex. fișa clientului pe telefon).
  new MutationObserver(later).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden'],
  });
  mq.addEventListener('change', later);
  // Secțiunile pliabile (<details>) nu schimbă DOM-ul la deschidere: tabelele din ele se verifică atunci.
  document.addEventListener('toggle', later, true);
  window.addEventListener('resize', later);
  // Fonturile încărcate mai târziu lățesc tabelele fără să schimbe DOM-ul.
  document.fonts?.ready.then(later);
  window.addEventListener('load', later);
  later();
}

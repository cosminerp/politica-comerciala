import * as React from 'react';
import { ArrowUpRightIcon, TriangleAlertIcon } from '../icons';
import { focusTo } from '../lib/focus';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/button-dialog';

// 2.24.0 · O valoare calculată (preț, cost, transport pe bucată, lei/kg…) pe care se poate apăsa: fereastra arată din
// ce se compune și duce direct la căsuța fiecărei valori care o influențează (în altă pagină, în aceeași fereastră sau
// în același tabel). `explain()` se calculează la deschidere și la fiecare modificare, deci fereastra rămâne la zi:
//   { title, subtitle, value, formula, rows: [{ label, value, detail, links }], missing: [{ label, link }], note }
// O legătură: { label, page, target } (salt cu focusTo; `target.label` = eticheta câmpului de evidențiat) sau
// { label, run } (acțiune locală: deschide fișa, evidențiază câmpul de alături).

export function CalcValue({ explain, children, className, id, title, block = false, ...rest }) {
  let [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        className={'calc-value' + (block ? ' calc-block' : '') + (className ? ' ' + className : '')}
        data-calc={id || ''}
        title={title || 'Din ce se compune și unde se modifică'}
        onClick={(ev) => {
          ev.stopPropagation();
          ev.preventDefault();
          setOpen(true);
        }}
        {...rest}
      >
        {children}
      </button>
      {open && <CalcDialog explain={explain} id={id} onClose={() => setOpen(false)} />}
    </>
  );
}

function safeExplain(explain) {
  try {
    return explain() || { rows: [] };
  } catch (e) {
    return { rows: [], missing: [{ label: e.message }] };
  }
}

export function CalcDialog({ explain, id, onClose }) {
  let info = safeExplain(explain),
    go = (l) => {
      onClose();
      // după închiderea ferestrei: fișa / căsuța de dedesubt poate primi cursorul
      l.run ? setTimeout(l.run, 30) : focusTo(undefined, l.page, l.target);
    },
    linkBtn = (l, k, primary) => (
      <button
        key={k}
        type="button"
        className={'cc-link' + (primary ? ' primary' : '')}
        data-calc-link={l.page || 'local'}
        onClick={() => go(l)}
      >
        {l.label} <ArrowUpRightIcon size={12} />
      </button>
    ),
    rows = (info.rows || []).filter(Boolean),
    missing = (info.missing || []).filter(Boolean);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin-dialog cost-cell-dialog calc-dialog" autoPrimary={false}>
        <div data-calc-dialog={id || ''}>
          <DialogHeader>
            <DialogTitle>{info.title || 'Calcul'}</DialogTitle>
            <DialogDescription>
              {info.subtitle || 'Din ce se compune și de unde se modifică'}
            </DialogDescription>
          </DialogHeader>
          {info.value != null && (
            <div className={'cc-value' + (missing.length ? ' partial' : '')}>
              <b>{info.value}</b>
            </div>
          )}
          {missing.length > 0 && (
            <div className="cc-missing" data-cc-missing>
              <TriangleAlertIcon size={16} />
              <div>
                <b>Lipsește</b>
                {missing.map((m, i) => (
                  <p key={i}>
                    <span>{m.label}</span>
                    {m.link && linkBtn(m.link, 'm' + i, true)}
                  </p>
                ))}
              </div>
            </div>
          )}
          {info.formula && (
            <p className="calc-formula" data-calc-formula>
              {info.formula}
            </p>
          )}
          {info.note && <p className="cc-note">{info.note}</p>}
          <ul className="cc-rows">
            {rows.map((r, i) => (
              <li key={i} className={r.hit ? 'hit' : ''} data-calc-row={r.label}>
                <div className="cc-row-head">
                  <span>{r.label}</span>
                  {r.value != null && r.value !== '' && <b>{r.value}</b>}
                </div>
                {r.detail && <small>{r.detail}</small>}
                {r.links?.filter(Boolean).length > 0 && (
                  <div className="cc-links">{r.links.filter(Boolean).map((l, k) => linkBtn(l, k))}</div>
                )}
              </li>
            ))}
          </ul>
          <p className="help-text">
            Legătura te duce direct la căsuța valorii. Calculul se reface pe loc; „Salvează” (sus) păstrează
            modificarea în ediție.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

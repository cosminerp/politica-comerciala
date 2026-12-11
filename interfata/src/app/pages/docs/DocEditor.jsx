import * as React from 'react';
import { toast } from 'sonner';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { Field, Textarea } from '../../components/ui/form-controls';
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  BoldIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  FileCheckIcon,
  ImageIcon,
  PlusIcon,
  RotateCcwIcon,
  UploadIcon,
  XIcon,
} from '../../icons';
import { dateRo } from '../procurement/ach-common';
import {
  REV_KIND,
  Rich,
  docApi,
  fileUrl,
  newBlockId,
  parseRich,
  pdfUrl,
  placeholderGroups,
  placeholderLabel,
  run,
  uploadFile,
  useDocs,
} from './docs-common';

// Editorul documentelor, ca la semnarea online a contractelor: pagina arată exact ca PDF-ul, câmpurile automate sunt
// etichete colorate, iar un clic pe un paragraf îl deschide pentru editare pe loc. Fără fonturi sau mărimi de ales:
// doar îngroșat (pentru titluri și puncte speciale), liste, tabele și imagini. Modificările se salvează ca ciornă
// (șablon general, produs sau client) și devin revizie doar prin „Emite revizia” / „Aprobă revizia generală”.

// ——— Textul editabil (contentEditable): îngroșat + etichete de câmpuri ————————————————————————————————————————————

var activeInput = null;

function chipNode(key, label) {
  let s = document.createElement('span');
  s.className = 'dk-chip';
  s.contentEditable = 'false';
  s.dataset.ph = key;
  s.textContent = label;
  return s;
}

function fillNode(el, text, labelOf) {
  el.textContent = '';
  for (let p of parseRich(text)) {
    let n = p.t === 'ph' ? chipNode(p.v, labelOf(p.v)) : document.createTextNode(p.v);
    if (p.bold) {
      let b = document.createElement('b');
      b.appendChild(n);
      el.appendChild(b);
    } else el.appendChild(n);
  }
}

/** DOM → text cu **…** și {{…}} (orice altă formatare lipită sau aplicată se pierde). */
function serialize(el) {
  let runs = [];
  let walk = (node, bold) => {
    for (let c of node.childNodes) {
      if (c.nodeType === 3) runs.push({ t: c.textContent.replace(/\*\*/g, '*'), bold });
      else if (c.nodeType === 1) {
        if (c.dataset?.ph) runs.push({ t: '{{' + c.dataset.ph + '}}', bold });
        else if (c.tagName === 'BR') runs.push({ t: ' ', bold });
        else {
          let w = c.style?.fontWeight,
            b = bold || ['B', 'STRONG'].includes(c.tagName) || w === 'bold' || +w >= 600;
          walk(c, b);
        }
      }
    }
  };
  walk(el, false);
  // Construcție simplă și sigură: grupăm bucățile consecutive cu același stil.
  let groups = [];
  for (let r of runs) {
    if (!r.t) continue;
    let g = groups[groups.length - 1];
    g && g.bold === r.bold ? (g.t += r.t) : groups.push({ ...r });
  }
  let out = groups
    .map((g) => {
      if (!g.bold) return g.t;
      let lead = g.t.match(/^\s*/)[0],
        tail = g.t.match(/\s*$/)[0],
        core = g.t.trim();
      return core ? lead + '**' + core + '**' + tail : g.t;
    })
    .join('');
  return out.replace(/\s+/g, ' ').trim();
}

function RichInput({ value, onChange, labelOf, className = '', onEnter, onEscape, autoFocus, ariaLabel }) {
  let ref = React.useRef(null),
    last = React.useRef(null);
  React.useLayoutEffect(() => {
    if (ref.current && last.current !== value) {
      fillNode(ref.current, value, labelOf);
      last.current = value;
    }
  }, [value, labelOf]);
  React.useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus();
      let r = document.createRange();
      r.selectNodeContents(ref.current);
      r.collapse(false);
      let s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
  }, [autoFocus]);
  let emit = () => {
    let t = serialize(ref.current);
    last.current = t;
    onChange(t);
  };
  let remember = () => {
    let s = window.getSelection();
    s.rangeCount &&
      ref.current.contains(s.anchorNode) &&
      (activeInput = { el: ref.current, range: s.getRangeAt(0).cloneRange(), emit });
  };
  return (
    <span
      ref={ref}
      className={'dk-input ' + className}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      spellCheck
      onInput={emit}
      onKeyUp={remember}
      onMouseUp={remember}
      onFocus={remember}
      onBlur={remember}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s+/g, ' '));
      }}
      onDrop={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onEnter?.();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onEscape?.();
        } else if ((e.ctrlKey || e.metaKey) && ['i', 'u'].includes(e.key.toLowerCase())) e.preventDefault();
      }}
    />
  );
}

/** Pune eticheta câmpului automat unde stă cursorul în ultimul text deschis. */
function insertField(key, label) {
  let a = activeInput;
  if (!a || !document.body.contains(a.el)) {
    toast.info('Dați clic în textul unde vreți câmpul, apoi alegeți-l din listă.');
    return;
  }
  a.el.focus();
  let s = window.getSelection();
  s.removeAllRanges();
  s.addRange(a.range);
  let r = s.getRangeAt(0);
  r.deleteContents();
  let chip = chipNode(key, label),
    space = document.createTextNode(' ');
  r.insertNode(space);
  r.insertNode(chip);
  r.setStartAfter(space);
  r.collapse(true);
  s.removeAllRanges();
  s.addRange(r);
  a.range = r.cloneRange();
  a.emit();
}

function boldNow() {
  document.execCommand('bold');
  activeInput?.emit();
}

// ——— Blocurile: afișare ——————————————————————————————————————————————————————————————————————————————

var TYPE_LABEL = {
  title: 'Titlu',
  h: 'Titlu de secțiune',
  p: 'Paragraf',
  box: 'Casetă',
  ul: 'Listă',
  checks: 'Listă cu bife',
  kv: 'Tabel etichetă – valoare',
  table: 'Tabel',
  auto: 'Bloc automat',
  hero: 'Titlul mare',
  spec: 'Specificații cu fotografia',
  gallery: 'Galerie de imagini',
  feature: 'Secțiune cu imagine',
};
var AUTO_LABEL = {
  drawings: 'Desenele tehnice (din dimensiunile produsului)',
  reports: 'Rapoartele de încercări (din registrul rapoartelor)',
  revisions: 'Istoricul reviziilor (automat)',
  signoff: 'Întocmit / Verificat / Aprobat (semnăturile la emitere)',
  docSignature: 'Semnătura declarației (la emitere)',
};

function Img({ id, className, alt = '' }) {
  return id ? (
    <img className={className} src={fileUrl(id)} alt={alt} loading="lazy" />
  ) : (
    <span className={'dk-noimg ' + (className || '')}>
      <ImageIcon size={18} />
    </span>
  );
}

function DocBlock({ b, ctx }) {
  let v = ctx.values,
    R = (t) => <Rich text={t} values={v} />;
  switch (b.t) {
    case 'title':
      return <h3 className="dk-title">{R(b.text)}</h3>;
    case 'h':
      return (
        <h4 className="dk-h">
          {ctx.numbered && b._n ? b._n + '. ' : ''}
          {R(b.text)}
        </h4>
      );
    case 'p':
      return <p className={'dk-p' + (b.small ? ' small' : '') + (b.center ? ' center' : '')}>{R(b.text)}</p>;
    case 'box':
      return <p className="dk-box">{R(b.text)}</p>;
    case 'ul':
      return (
        <ul className={'dk-ul level-' + (b.level || 1)}>
          {b.items.map((t, i) => (
            <li key={i}>{R(t)}</li>
          ))}
        </ul>
      );
    case 'checks':
      return (
        <ul className="dk-checks">
          {b.items.map((it, i) => (
            <li key={i}>
              <span className="dk-mark">{it.on ? '☑' : '☐'}</span>
              {R(it.text)}
            </li>
          ))}
        </ul>
      );
    case 'kv':
      return (
        <table className="dk-table kv">
          <tbody>
            {b.rows.map((r, i) => (
              <tr key={i}>
                <th>{R(r[0])}</th>
                <td>{R(r[1])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case 'table': {
      let sum = b.cols.reduce((s, c) => s + +c.w, 0) || 1;
      return (
        <table className="dk-table">
          <colgroup>
            {b.cols.map((c, i) => (
              <col key={i} style={{ width: (100 * c.w) / sum + '%' }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {b.cols.map((c, i) => (
                <th key={i}>{R(c.label)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, i) => (
              <tr key={i}>
                {b.cols.map((c, j) => (
                  <td key={j} className={'al-' + c.align}>
                    {R(r[j] || '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    case 'auto':
      return <AutoBlock kind={b.kind} ctx={ctx} />;
    default:
      return null;
  }
}

function AutoBlock({ kind, ctx }) {
  let m = ctx.model;
  if (kind === 'drawings')
    return (
      <div className="dk-auto drawings">
        <img src={ctx.drawingUrl} alt="Desenele tehnice ale produsului" />
        {m.drawing?.photoFileId && <Img id={m.drawing.photoFileId} className="dk-photo" />}
      </div>
    );
  if (kind === 'reports')
    return m.reports?.length ? (
      <table className="dk-table">
        <thead>
          <tr>
            <th>Analiza</th>
            <th>Laborator</th>
            <th>Raport nr.</th>
            <th>Data</th>
          </tr>
        </thead>
        <tbody>
          {m.reports.map((r, i) => (
            <tr key={i}>
              <td>{r.name}</td>
              <td>{r.lab}</td>
              <td className="al-center">{r.number}</td>
              <td className="al-center">{r.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : (
      <p className="dk-p muted">Nu sunt rapoarte de încercări asociate acestui produs.</p>
    );
  if (kind === 'revisions')
    return (
      <table className="dk-table">
        <thead>
          <tr>
            <th style={{ width: '12%' }}>Revizia</th>
            <th style={{ width: '16%' }}>Data</th>
            <th>Descrierea modificării</th>
          </tr>
        </thead>
        <tbody>
          {(m.revisions || []).map((r, i) => (
            <tr key={i}>
              <td className="al-center">{r.rev}</td>
              <td className="al-center">{r.date}</td>
              <td>{r.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  if (kind === 'signoff') return <Signoff m={m} />;
  if (kind === 'docSignature')
    return (
      <div className="dk-sign">
        <p className="dk-p">
          Semnat pentru și în numele: <b>{m.values.companyName}</b>
        </p>
        <p className="dk-p">
          Locul și data emiterii: {m.values.place}, {m.draft ? '—' : m.values.date}
        </p>
        <p className="dk-p">
          Nume, funcție: <b>{m.values.signerName}</b>, {m.values.signerFunction}
        </p>
        <p className="dk-p">
          Semnătura: {m.draft ? <i className="muted">(se semnează la emitere)</i> : null}
        </p>
      </div>
    );
  return <p className="dk-p muted">{AUTO_LABEL[kind]}</p>;
}

function Signoff({ m }) {
  return (
    <table className="dk-table signoff">
      <thead>
        <tr>
          {['prepared', 'checked', 'approved'].map((k) => (
            <th key={k}>{m.signers[k].role}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {['prepared', 'checked', 'approved'].map((k) => (
            <td key={k} className="al-center">
              {m.signers[k].name}
            </td>
          ))}
        </tr>
        <tr className="sig">
          {['prepared', 'checked', 'approved'].map((k) => (
            <td key={k}>
              {!m.draft && m.signers[k].fileId ? (
                <Img id={m.signers[k].fileId} className="dk-sigimg" />
              ) : null}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

// ——— Fișa de prezentare: aceeași așezare ca PDF-ul ————————————————————————————————————————————————————

function PresBlock({ b, ctx }) {
  let v = ctx.values,
    R = (t) => <Rich text={t} values={v} />,
    m = ctx.model;
  switch (b.t) {
    case 'hero':
      return (
        <div className="pr-hero">
          <span className="pr-big">{R(b.text)}</span>
          {b.badge && <span className="pr-badge">{R(b.badge)}</span>}
          {b.sub && <span className="pr-sub">{R(b.sub)}</span>}
        </div>
      );
    case 'spec':
      return (
        <div className="pr-card pr-spec">
          <div className="pr-photo">
            <div className="pr-dims">
              <span className="pr-dia">ø {v.diameter ?? '—'} mm</span>
              <div className="pr-photo-in">
                {m.drawing?.photoFileId ? (
                  <img src={fileUrl(m.drawing.photoFileId)} alt="" />
                ) : (
                  <img src={ctx.drawingUrl} alt="" />
                )}
                <span className="pr-h">h {v.height ?? '—'} mm</span>
              </div>
            </div>
          </div>
          <div className="pr-specs">
            <Label t={b.title} v={v} />
            <dl>
              {b.rows.map((r, i) => (
                <div key={i}>
                  <dt>{R(r[0])}</dt>
                  <dd>{R(r[1])}</dd>
                </div>
              ))}
            </dl>
            {b.note && <p className="pr-note">{R(b.note)}</p>}
          </div>
        </div>
      );
    case 'gallery':
      return (
        <div className={'pr-card pr-gallery ' + (b.style || 'row')}>
          <Label t={b.title} sub={b.sub} v={v} />
          <div className="pr-items" style={{ '--n': b.items.length }}>
            {b.items.map((it, i) => (
              <div key={i} className="pr-item">
                <Img id={it.img} className="pr-img" />
                <div>
                  <b>{R(it.title)}</b>
                  {it.text && <p>{R(it.text)}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case 'feature':
      return (
        <div className="pr-card pr-feature">
          <div>
            <Label t={b.title} v={v} />
            {b.heading && <h4>{R(b.heading)}</h4>}
            {b.text && <p>{R(b.text)}</p>}
          </div>
          {b.img && <Img id={b.img} className="pr-fimg" />}
        </div>
      );
    default:
      return (
        <div className="pr-card pr-free">
          <DocBlock b={b} ctx={ctx} />
        </div>
      );
  }
}

function Label({ t, sub, v }) {
  return (
    <div className="pr-label">
      <i />
      <b>
        <Rich text={t} values={v} plain />
      </b>
      {sub && (
        <small>
          <Rich text={sub} values={v} plain />
        </small>
      )}
    </div>
  );
}

// ——— Blocurile: editare pe loc ————————————————————————————————————————————————————————————————————————

function ImagePicker({ value, onPick, onClose }) {
  let [list, setList] = React.useState(null),
    [busy, setBusy] = React.useState(false),
    [q, setQ] = React.useState(''),
    input = React.useRef(null);
  React.useEffect(() => {
    docApi('images').then(
      (r) => setList(r.images),
      (e) => toast.error(e.message),
    );
  }, []);
  async function upload(f) {
    setBusy(true);
    let r = await run(() => uploadFile(f, 'image'));
    setBusy(false);
    r && onPick(r.id);
  }
  let shown = (list || []).filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="dk-dialog wide">
        <DialogHeader>
          <DialogTitle>Alegeți imaginea</DialogTitle>
          <DialogDescription>
            Imaginile livrate cu platforma și cele încărcate. O imagine nouă (JPG sau PNG) se încarcă o
            singură dată și se poate folosi în orice fișă.
          </DialogDescription>
        </DialogHeader>
        <div className="dk-picker-tools">
          <input
            className="rec-search"
            placeholder="Caută după nume…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Caută imagini"
          />
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png"
            hidden
            onChange={(e) => e.target.files[0] && upload(e.target.files[0])}
          />
          <Button variant="outline" disabled={busy} onClick={() => input.current.click()}>
            <UploadIcon /> {busy ? 'Se încarcă…' : 'Încarcă o imagine'}
          </Button>
          {value && (
            <Button variant="ghost" onClick={() => onPick(null)}>
              Fără imagine
            </Button>
          )}
        </div>
        <div className="dk-picker">
          {!list ? (
            <p className="muted">Se încarcă…</p>
          ) : (
            shown.map((x) => (
              <button
                key={x.id}
                type="button"
                className={x.id === value ? 'on' : ''}
                onClick={() => onPick(x.id)}
                title={x.name}
              >
                <img src={fileUrl(x.id)} alt="" loading="lazy" />
                <small>{x.name}</small>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ImageField({ value, onChange, label = 'Imaginea' }) {
  let [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        className="dk-imgfield"
        onClick={() => setOpen(true)}
        aria-label={label + ': schimbă'}
      >
        <Img id={value} className="dk-imgthumb" />
        <span>
          <ImageIcon size={13} /> Schimbă
        </span>
      </button>
      {open && (
        <ImagePicker
          value={value}
          onClose={() => setOpen(false)}
          onPick={(id) => {
            onChange(id);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

/** Formularul pe loc al unui bloc: aceleași rânduri ca în pagină, fiecare text editabil. */
function BlockForm({ draft, setDraft, labelOf, onSave, onCancel }) {
  let up = (k, v) => setDraft((d) => ({ ...d, [k]: v })),
    rich = (val, set, extra = {}) => (
      <RichInput
        value={val}
        onChange={set}
        labelOf={labelOf}
        onEnter={onSave}
        onEscape={onCancel}
        {...extra}
      />
    ),
    list = (key, make) => ({
      add: () => setDraft((d) => ({ ...d, [key]: [...d[key], make()] })),
      del: (i) => setDraft((d) => ({ ...d, [key]: d[key].filter((_, j) => j !== i) })),
      set: (i, v) => setDraft((d) => ({ ...d, [key]: d[key].map((x, j) => (j === i ? v : x)) })),
    }),
    b = draft;
  let Del = ({ onClick, label }) => (
    <button type="button" className="dk-mini" onClick={onClick} aria-label={label} title={label}>
      <XIcon size={12} />
    </button>
  );
  switch (b.t) {
    case 'title':
    case 'h':
    case 'p':
    case 'box':
      return (
        <div className="dk-form">
          {rich(b.text, (t) => up('text', t), {
            autoFocus: true,
            className: 'block ' + b.t,
            ariaLabel: TYPE_LABEL[b.t],
          })}
          {b.t === 'p' && (
            <label className="dk-opt">
              <input
                type="checkbox"
                checked={!!b.small}
                onChange={(e) => up('small', e.target.checked || undefined)}
              />{' '}
              notă (text mic, gri)
            </label>
          )}
        </div>
      );
    case 'ul':
    case 'checks': {
      let L = list('items', () => (b.t === 'checks' ? { text: 'Element nou.', on: true } : 'Element nou.'));
      return (
        <div className="dk-form">
          {b.items.map((it, i) => (
            <div key={i} className="dk-row">
              {b.t === 'checks' ? (
                <button
                  type="button"
                  className="dk-check"
                  onClick={() => L.set(i, { ...it, on: !it.on })}
                  aria-label="Bifat / nebifat"
                >
                  {it.on ? '☑' : '☐'}
                </button>
              ) : (
                <span className="dk-bullet">•</span>
              )}
              {rich(
                b.t === 'checks' ? it.text : it,
                (t) => L.set(i, b.t === 'checks' ? { ...it, text: t } : t),
                {
                  autoFocus: i === 0,
                  className: 'block',
                  ariaLabel: 'Element ' + (i + 1),
                },
              )}
              {b.items.length > 1 && <Del onClick={() => L.del(i)} label="Șterge elementul" />}
            </div>
          ))}
          <button type="button" className="dk-addrow" onClick={L.add}>
            <PlusIcon size={12} /> Element
          </button>
          {b.t === 'ul' && (
            <label className="dk-opt">
              <input
                type="checkbox"
                checked={b.level === 2}
                onChange={(e) => up('level', e.target.checked ? 2 : 1)}
              />{' '}
              subpunct (nivelul 2)
            </label>
          )}
        </div>
      );
    }
    case 'kv':
    case 'spec': {
      let L = list('rows', () => ['Etichetă', 'Valoare']);
      return (
        <div className="dk-form">
          {b.t === 'spec' && (
            <div className="dk-row">
              {rich(b.title, (t) => up('title', t), {
                className: 'block label',
                ariaLabel: 'Titlul secțiunii',
              })}
            </div>
          )}
          {b.rows.map((r, i) => (
            <div key={i} className="dk-row kv">
              {rich(r[0], (t) => L.set(i, [t, r[1]]), {
                autoFocus: i === 0 && b.t === 'kv',
                className: 'block',
                ariaLabel: 'Eticheta ' + (i + 1),
              })}
              {rich(r[1], (t) => L.set(i, [r[0], t]), {
                className: 'block',
                ariaLabel: 'Valoarea ' + (i + 1),
              })}
              {b.rows.length > 1 && <Del onClick={() => L.del(i)} label="Șterge rândul" />}
            </div>
          ))}
          <button type="button" className="dk-addrow" onClick={L.add}>
            <PlusIcon size={12} /> Rând
          </button>
          {b.t === 'spec' && (
            <div className="dk-row">
              {rich(b.note || '', (t) => up('note', t), {
                className: 'block small',
                ariaLabel: 'Nota de sub tabel',
              })}
            </div>
          )}
        </div>
      );
    }
    case 'table': {
      let L = list('rows', () => b.cols.map(() => ''));
      return (
        <div className="dk-form">
          <div className="dk-grid" style={{ '--cols': b.cols.length }}>
            {b.cols.map((c, j) => (
              <span key={'h' + j} className="dk-grid-head">
                {rich(
                  c.label,
                  (t) =>
                    up(
                      'cols',
                      b.cols.map((x, k) => (k === j ? { ...x, label: t } : x)),
                    ),
                  {
                    className: 'block',
                    ariaLabel: 'Capul coloanei ' + (j + 1),
                  },
                )}
              </span>
            ))}
            {b.rows.map((r, i) =>
              b.cols.map((c, j) => (
                <span key={i + ':' + j} className="dk-grid-cell">
                  {rich(
                    r[j] || '',
                    (t) =>
                      L.set(
                        i,
                        b.cols.map((_, k) => (k === j ? t : r[k] || '')),
                      ),
                    {
                      className: 'block',
                      ariaLabel: 'Rândul ' + (i + 1) + ', coloana ' + (j + 1),
                    },
                  )}
                  {j === b.cols.length - 1 && b.rows.length > 1 && (
                    <Del onClick={() => L.del(i)} label="Șterge rândul" />
                  )}
                </span>
              )),
            )}
          </div>
          <button type="button" className="dk-addrow" onClick={L.add}>
            <PlusIcon size={12} /> Rând
          </button>
        </div>
      );
    }
    case 'hero':
      return (
        <div className="dk-form">
          <div className="dk-row">
            {rich(b.text, (t) => up('text', t), {
              autoFocus: true,
              className: 'block',
              ariaLabel: 'Titlul mare',
            })}
          </div>
          <div className="dk-row">
            {rich(b.badge || '', (t) => up('badge', t), {
              className: 'block',
              ariaLabel: 'Eticheta colorată',
            })}
          </div>
          <div className="dk-row">
            {rich(b.sub || '', (t) => up('sub', t), { className: 'block', ariaLabel: 'Subtitlul' })}
          </div>
        </div>
      );
    case 'gallery': {
      let L = list('items', () => ({ img: null, title: 'Element nou', text: '' }));
      return (
        <div className="dk-form">
          <div className="dk-row">
            {rich(b.title, (t) => up('title', t), {
              autoFocus: true,
              className: 'block label',
              ariaLabel: 'Titlul secțiunii',
            })}
            {rich(b.sub || '', (t) => up('sub', t), {
              className: 'block small',
              ariaLabel: 'Subtitlul secțiunii',
            })}
          </div>
          <div className="dk-gal">
            {b.items.map((it, i) => (
              <div key={i} className="dk-gal-item">
                <ImageField value={it.img} onChange={(id) => L.set(i, { ...it, img: id })} />
                {rich(it.title, (t) => L.set(i, { ...it, title: t }), {
                  className: 'block',
                  ariaLabel: 'Titlul imaginii ' + (i + 1),
                })}
                {b.style !== 'tiles' &&
                  rich(it.text, (t) => L.set(i, { ...it, text: t }), {
                    className: 'block small',
                    ariaLabel: 'Textul imaginii ' + (i + 1),
                  })}
                {b.items.length > 1 && <Del onClick={() => L.del(i)} label="Șterge imaginea" />}
              </div>
            ))}
            {b.items.length < 8 && (
              <button type="button" className="dk-addrow" onClick={L.add}>
                <PlusIcon size={12} /> Imagine
              </button>
            )}
          </div>
        </div>
      );
    }
    case 'feature':
      return (
        <div className="dk-form dk-feat">
          <div>
            {rich(b.title, (t) => up('title', t), {
              autoFocus: true,
              className: 'block label',
              ariaLabel: 'Titlul secțiunii',
            })}
            {rich(b.heading || '', (t) => up('heading', t), {
              className: 'block heading',
              ariaLabel: 'Titlul',
            })}
            {rich(b.text || '', (t) => up('text', t), { className: 'block', ariaLabel: 'Textul' })}
          </div>
          <ImageField value={b.img} onChange={(id) => up('img', id)} />
        </div>
      );
    default:
      return <p className="muted">{AUTO_LABEL[b.kind] || 'Bloc automat: se completează singur.'}</p>;
  }
}

var NEW_BLOCKS = {
  document: [
    ['p', 'Paragraf', { t: 'p', text: 'Text nou.' }],
    ['h', 'Titlu de secțiune', { t: 'h', text: 'Secțiune nouă' }],
    ['ul', 'Listă', { t: 'ul', items: ['Element nou.'], level: 1 }],
    ['checks', 'Listă cu bife', { t: 'checks', items: [{ text: 'Element nou.', on: true }] }],
    ['kv', 'Tabel etichetă – valoare', { t: 'kv', rows: [['Etichetă', 'Valoare']] }],
    ['box', 'Casetă', { t: 'box', text: 'Text evidențiat.' }],
  ],
  presentation: [
    ['p', 'Text', { t: 'p', text: 'Text nou.' }],
    [
      'gallery',
      'Galerie de imagini',
      {
        t: 'gallery',
        title: 'Secțiune nouă',
        sub: '',
        style: 'tiles',
        items: [{ img: null, title: 'Imagine', text: '' }],
      },
    ],
    [
      'feature',
      'Secțiune cu imagine',
      { t: 'feature', title: 'Secțiune nouă', heading: 'Titlu', text: 'Text.', img: null },
    ],
  ],
};

function AddMenu({ layout, onAdd }) {
  let [open, setOpen] = React.useState(false);
  return (
    <span className="dk-addmenu">
      <button
        type="button"
        className="dk-tool"
        onClick={() => setOpen(!open)}
        title="Adaugă un bloc după acesta"
      >
        <PlusIcon size={13} /> Adaugă după
      </button>
      {open && (
        <span className="dk-menu" role="menu">
          {NEW_BLOCKS[layout].map(([k, l, tpl]) => (
            <button
              key={k}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onAdd({ ...structuredClone(tpl), id: newBlockId() });
              }}
            >
              {l}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

// ——— Pagina (hârtia) ————————————————————————————————————————————————————————————————————————————————

function numberHeadings(blocks) {
  let n = 0;
  return blocks.map((b) => (b.t === 'h' ? { ...b, _n: ++n } : b));
}

function Paper({
  model,
  blocks,
  values,
  ctx,
  edit,
  selected,
  setSelected,
  renderTools,
  meta,
  onMeta,
  labelOf,
}) {
  let pres = model.layout === 'presentation',
    list = pres ? blocks : numberHeadings(blocks),
    wrap = (b, body) => {
      let mark = ctx.markOf(b),
        isSel = selected === b.id;
      return (
        <div
          key={b.id}
          className={
            'dk-block' +
            (isSel ? ' selected' : '') +
            (mark ? ' mark-' + mark.kind : '') +
            (b._off ? ' off' : '') +
            (edit ? ' editable' : '')
          }
          data-block={b.id}
          data-type={b.t}
          onClick={(e) => {
            if (!edit || isSel || e.target.closest('.dk-toolbar, .dk-form, button, a')) return;
            setSelected(b.id);
          }}
        >
          {mark && (
            <span className="dk-mark-tag" title={mark.title}>
              {mark.label}
            </span>
          )}
          {b._off && <span className="dk-off-tag">{b._off}</span>}
          {isSel ? renderTools(b) : body}
        </div>
      );
    };
  let title = meta?.title ?? model.title;
  return (
    <div className={'dk-paper-wrap'}>
      <article
        className={'dk-paper ' + (pres ? 'pres accent-' + (model.accent || 'red') : 'doc')}
        lang={model.lang || 'ro'}
        aria-label="Documentul"
      >
        {model.draft && <span className="dk-watermark">{model.lang === 'en' ? 'DRAFT' : 'CIORNĂ'}</span>}
        {pres ? (
          <header className="pr-head">
            <img src="logo-electric.svg" alt="ELECTRIC" />
            <div>
              {onMeta ? (
                <>
                  <RichInput
                    value={title}
                    onChange={(t) => onMeta('title', t)}
                    labelOf={labelOf}
                    className="pr-title"
                    ariaLabel="Titlul fișei"
                  />
                  <RichInput
                    value={meta.subtitle || ''}
                    onChange={(t) => onMeta('subtitle', t)}
                    labelOf={labelOf}
                    className="pr-subtitle"
                    ariaLabel="Subtitlul fișei"
                  />
                </>
              ) : (
                <>
                  <h2 className="pr-title">{title}</h2>
                  <p className="pr-subtitle">
                    <Rich text={model.meta?.subtitle || ''} values={values} plain />
                  </p>
                </>
              )}
            </div>
          </header>
        ) : (
          <header className="dk-head">
            <img src="logo-electric.svg" alt="ELECTRIC" />
            <div className="dk-head-title">
              {onMeta ? (
                <RichInput
                  value={title}
                  onChange={(t) => onMeta('title', t)}
                  labelOf={labelOf}
                  className="dk-head-input"
                  ariaLabel="Titlul documentului"
                />
              ) : (
                <b>{title}</b>
              )}
              {model.client && <small>Variantă pentru {model.client.name}</small>}
            </div>
            <dl>
              <div>
                <dt>Cod:</dt>
                <dd>{model.code}</dd>
              </div>
              <div>
                <dt>Revizia:</dt>
                <dd>{model.rev}</dd>
              </div>
              <div>
                <dt>Data:</dt>
                <dd>{model.draft ? '—' : model.date}</dd>
              </div>
            </dl>
          </header>
        )}
        <div className={pres ? 'pr-body' : 'dk-body'}>
          {list.map((b) => wrap(b, pres ? <PresBlock b={b} ctx={ctx} /> : <DocBlock b={b} ctx={ctx} />))}
        </div>
        {pres ? (
          <footer className="pr-foot">
            <small>
              {model.code} · Rev. {model.rev} ·{' '}
              {model.draft ? (model.lang === 'en' ? 'draft' : 'ciornă') : model.date}
              {model.client ? ' · ' + model.client.name : ''}
            </small>
            <div>
              {onMeta ? (
                <>
                  <RichInput
                    value={meta.footer || ''}
                    onChange={(t) => onMeta('footer', t)}
                    labelOf={labelOf}
                    className="pr-foot-l"
                    ariaLabel="Subsolul"
                  />
                  <RichInput
                    value={meta.site || ''}
                    onChange={(t) => onMeta('site', t)}
                    labelOf={labelOf}
                    className="pr-foot-r"
                    ariaLabel="Site-ul"
                  />
                </>
              ) : (
                <>
                  <span className="pr-foot-l">
                    <Rich text={model.meta?.footer || ''} values={values} plain />
                  </span>
                  <span className="pr-foot-r">
                    <Rich text={model.meta?.site || ''} values={values} plain />
                  </span>
                </>
              )}
            </div>
          </footer>
        ) : (
          <footer className="dk-foot">
            {(values.companyName || 'ELECTRIC SRL') +
              ' | Document controlat | ' +
              model.code +
              ' · Rev. ' +
              model.rev}
            {model.signoff === 'page' && <Signoff m={model} />}
          </footer>
        )}
      </article>
    </div>
  );
}

// ——— Panoul lateral: câmpurile automate ————————————————————————————————————————————————————————————————

function FieldPalette({ cat, boot }) {
  let groups = placeholderGroups(cat, boot);
  return (
    <div className="dk-palette" aria-label="Câmpuri automate">
      <p className="dk-hint">
        Dați clic în text, apoi pe un câmp: se completează singur din datele produsului.
      </p>
      {groups.map((g, i) => (
        <details key={g.title} open={i === 0}>
          <summary>{g.title}</summary>
          <div>
            {g.items.map(([k, l]) => (
              <button
                key={k}
                type="button"
                className="dk-chip as-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertField(k, l)}
                title={'{{' + k + '}}'}
              >
                {l}
              </button>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function Revisions({ list, link }) {
  if (!list?.length) return <p className="muted">Nicio revizie emisă încă.</p>;
  return (
    <ol className="dk-revs">
      {list.map((r) => (
        <li key={r.rev}>
          <a href={link(r.rev)} target="_blank" rel="noopener">
            Rev. {r.rev}
          </a>
          <span>
            {dateRo(r.date)} · {r.by?.name}
            {r.kind ? ' · ' + (REV_KIND[r.kind] || r.kind) : ''}
          </span>
          <small>{r.desc}</small>
        </li>
      ))}
    </ol>
  );
}

// ——— Editorul documentului unui produs (pe produs sau pe client) ——————————————————————————————————————————————

export function DocEditor({ dossier, type, clientId: initialClient, onClose, onChanged }) {
  let { boot, reload } = useDocs(),
    cat = boot.categories.find((c) => c.id === dossier.cat),
    info = cat.typeInfo[type],
    [clientId, setClientId] = React.useState(initialClient || null),
    [data, setData] = React.useState(null),
    [selected, setSelected] = React.useState(null),
    [draft, setDraft] = React.useState(null),
    [issue, setIssue] = React.useState(false),
    [addClient, setAddClient] = React.useState(false),
    canEdit = boot.me.can.edit,
    load = React.useCallback(async () => {
      let q = new URLSearchParams({ productId: dossier.id, type });
      clientId && q.set('clientId', clientId);
      try {
        setData(await docApi('doc?' + q.toString()));
      } catch (e) {
        toast.error(e.message);
      }
    }, [dossier.id, type, clientId]);
  React.useEffect(() => {
    setData(null);
    setSelected(null);
    load();
  }, [load]);
  let labelOf = React.useCallback((k) => placeholderLabel(k, cat, boot), [cat, boot]);
  React.useEffect(() => {
    let b = data?.model.blocks.find((x) => x.id === selected);
    setDraft(b ? structuredClone(b) : null);
  }, [selected, data]);
  if (!data) return <div className="ach-loading" aria-busy="true" />;
  let m = data.model,
    ov = data.overrides || {},
    pov = data.productOverrides || {},
    variants = (dossier.docs[type]?.clients || []).map((c) => c.id),
    offered = Object.keys(boot.offered?.[dossier.id] || {}),
    clientName = (id) => boot.clients.find((c) => c.id === id)?.name || id,
    ctx = {
      model: m,
      values: m.values,
      numbered: m.numbered,
      drawingUrl: 'api/ppwr/drawing?productId=' + encodeURIComponent(dossier.id),
      markOf: (b) =>
        clientId && ov[b.id]
          ? {
              kind: 'client',
              label: b.source === 'added' ? 'adăugat · client' : 'modificat · client',
              title: 'Modificare doar pentru ' + clientName(clientId),
            }
          : pov[b.id]
            ? {
                kind: 'product',
                label: b.source === 'added' ? 'adăugat · produs' : 'modificat · produs',
                title: 'Modificare pentru acest produs (toți clienții)',
              }
            : null,
    };
  async function save(blockId, block) {
    let r = await run(() =>
      docApi('doc/override', { productId: dossier.id, type, clientId, blockId, block }),
    );
    if (r) {
      setSelected(null);
      await load();
      onChanged?.();
    }
  }
  let scopeLabel = clientId ? 'doar pentru ' + clientName(clientId) : 'pentru produs (toți clienții)',
    tools = (b) => {
      let mine = !!ov[b.id],
        added = b.source === 'added' && mine;
      return (
        <div className="dk-editing">
          <div className="dk-toolbar" role="toolbar" aria-label="Editare bloc">
            <span className="dk-tool-kind">{TYPE_LABEL[b.t]}</span>
            <button
              type="button"
              className="dk-tool"
              onMouseDown={(e) => e.preventDefault()}
              onClick={boldNow}
              title="Îngroșat (titluri și puncte speciale)"
            >
              <BoldIcon size={13} />
            </button>
            {b.t !== 'auto' && (
              <button
                type="button"
                className="dk-tool primary"
                onClick={() => save(b.id, { ...draft, after: undefined, source: undefined })}
              >
                <CheckIcon size={13} /> Salvează ciorna
              </button>
            )}
            <button type="button" className="dk-tool" onClick={() => setSelected(null)}>
              Renunță
            </button>
            <AddMenu layout={m.layout} onAdd={(nb) => save(nb.id, { ...nb, after: b.id })} />
            {mine && !added && (
              <button
                type="button"
                className="dk-tool"
                onClick={() => save(b.id, null)}
                title="Șterge modificarea și revino la textul șablonului"
              >
                <RotateCcwIcon size={13} /> Revino la șablon
              </button>
            )}
            <button
              type="button"
              className="dk-tool danger"
              onClick={() => save(b.id, added ? null : { hidden: true })}
              title={added ? 'Șterge blocul adăugat' : 'Blocul nu apare în documentul ' + scopeLabel}
            >
              <EyeOffIcon size={13} /> {added ? 'Șterge' : 'Ascunde'}
            </button>
          </div>
          {draft && (
            <BlockForm
              draft={draft}
              setDraft={setDraft}
              labelOf={labelOf}
              onSave={() => save(b.id, { ...draft, after: undefined, source: undefined })}
              onCancel={() => setSelected(null)}
            />
          )}
        </div>
      );
    };
  let hidden = Object.entries(ov).filter(([, b]) => b.hidden);
  return (
    <div className="dk-editor">
      <div className="dk-editor-bar">
        <button type="button" className="rec-back" onClick={onClose}>
          <ArrowLeftIcon size={16} /> Înapoi la dosar
        </button>
        <div className="dk-editor-title">
          <b>
            {info.short} · {m.code}
          </b>
          <span>{m.values.name}</span>
        </div>
        <a
          className="rec-btn neutral"
          href={pdfUrl({ productId: dossier.id, type, clientId })}
          target="_blank"
          rel="noopener"
        >
          <EyeIcon size={14} /> PDF ciornă
        </a>
        {canEdit && (
          <button
            type="button"
            className="rec-btn brand"
            disabled={!m.pending?.length}
            onClick={() => setIssue(true)}
            title={m.pending?.length ? '' : 'Nicio modificare de emis'}
          >
            <FileCheckIcon size={14} /> Emite revizia {m.rev}
          </button>
        )}
      </div>
      <div className="dk-editor-main">
        <Paper
          model={m}
          blocks={m.blocks}
          values={m.values}
          ctx={ctx}
          edit={canEdit}
          selected={selected}
          setSelected={setSelected}
          renderTools={tools}
          labelOf={labelOf}
        />
        <aside className="dk-side">
          <section>
            <h3>Pentru cine modificați</h3>
            <div className="dk-scopes" role="radiogroup" aria-label="Pentru cine modificați">
              <button
                type="button"
                role="radio"
                aria-checked={!clientId}
                className={!clientId ? 'on' : ''}
                onClick={() => setClientId(null)}
              >
                Produs · toți clienții
              </button>
              {variants.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={clientId === id}
                  className={clientId === id ? 'on client' : 'client'}
                  onClick={() => setClientId(id)}
                >
                  Client · {clientName(id)}
                </button>
              ))}
            </div>
            {canEdit &&
              (addClient ? (
                <select
                  className="native-choice"
                  autoFocus
                  defaultValue=""
                  aria-label="Clientul pentru varianta nouă"
                  onChange={(e) => {
                    e.target.value && setClientId(e.target.value);
                    setAddClient(false);
                  }}
                >
                  <option value="">Alegeți clientul…</option>
                  {offered.length > 0 && (
                    <optgroup label="Au ofertat produsul">
                      {offered
                        .filter((id) => !variants.includes(id))
                        .map((id) => (
                          <option key={id} value={id}>
                            {clientName(id)}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  <optgroup label="Toți clienții">
                    {boot.clients
                      .filter((c) => !variants.includes(c.id) && !offered.includes(c.id))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </optgroup>
                </select>
              ) : (
                <button type="button" className="dk-link" onClick={() => setAddClient(true)}>
                  <PlusIcon size={12} /> Variantă pentru un client
                </button>
              ))}
            <p className="dk-hint">
              {clientId
                ? 'Modificările de aici apar doar în documentul acestui client (revizia ' + m.rev + ').'
                : 'Modificările de aici apar în documentul produsului, la toți clienții. Pentru toate produsele: Șabloane.'}
            </p>
          </section>
          <section>
            <h3>Ciorna · Rev. {m.rev}</h3>
            {m.pending?.length ? (
              <ul className="dk-pending">
                {m.pending.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ) : (
              <p className="dk-hint">Identică cu ultima revizie emisă.</p>
            )}
            {hidden.length > 0 && (
              <div className="dk-hidden">
                <small>Blocuri ascunse:</small>
                {hidden.map(([id]) => (
                  <button
                    key={id}
                    type="button"
                    className="dk-link"
                    onClick={() => save(id, null)}
                    disabled={!canEdit}
                  >
                    <EyeIcon size={12} /> {id}
                  </button>
                ))}
              </div>
            )}
          </section>
          {canEdit && (
            <section>
              <h3>Câmpuri automate</h3>
              <FieldPalette cat={cat} boot={boot} />
            </section>
          )}
          <section>
            <h3>Revizii emise</h3>
            <Revisions
              list={data.revisions}
              link={(rev) => pdfUrl({ productId: dossier.id, type, clientId, rev })}
            />
          </section>
          <section className="dk-legend">
            <span className="dk-field">Câmp automat</span>
            <span className="lg product">modificat pentru produs</span>
            <span className="lg client">modificat pentru client</span>
          </section>
        </aside>
      </div>
      {issue && (
        <IssueDialog
          dossier={dossier}
          cat={cat}
          type={type}
          clientId={clientId}
          clientName={clientId && clientName(clientId)}
          pending={m.pending}
          rev={m.rev}
          onClose={() => setIssue(false)}
          onDone={async () => {
            setIssue(false);
            await load();
            await reload();
            onChanged?.();
          }}
        />
      )}
    </div>
  );
}

export function IssueDialog({ dossier, cat, type, clientId, clientName, pending, rev, onClose, onDone }) {
  let [desc, setDesc] = React.useState(''),
    [types, setTypes] = React.useState(() =>
      type ? [type] : cat.types.filter((t) => dossier.docs[t]?.pending?.length),
    ),
    [busy, setBusy] = React.useState(false);
  async function go() {
    setBusy(true);
    let r = await run(
      () => docApi('doc/issue', { productId: dossier.id, types, clientId, desc }),
      (r) => 'Emis: ' + r.issued.map((i) => cat.typeInfo[i.type].short + ' rev. ' + i.rev).join(', ') + '.',
    );
    setBusy(false);
    r && onDone(r);
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="dk-dialog">
        <DialogHeader>
          <DialogTitle>Emite revizia{rev ? ' ' + rev : ''}</DialogTitle>
          <DialogDescription>
            {clientId
              ? 'Revizia se emite doar pentru ' + clientName + '. Ceilalți clienți păstrează documentul lor.'
              : 'Revizia se emite pentru produs; variantele clienților o preiau automat, cu modificările lor.'}{' '}
            Documentul emis primește semnăturile și ștampila și apare clienților în portal.
          </DialogDescription>
        </DialogHeader>
        {!type && (
          <div className="dk-types">
            {cat.types.map((t) => (
              <label key={t} className="dk-opt">
                <input
                  type="checkbox"
                  checked={types.includes(t)}
                  onChange={(e) => setTypes((x) => (e.target.checked ? [...x, t] : x.filter((y) => y !== t)))}
                />
                {cat.typeInfo[t].name}
                {dossier.docs[t]?.pending?.length ? (
                  <small> · {dossier.docs[t].pending.join(', ')}</small>
                ) : (
                  <small> · fără modificări</small>
                )}
              </label>
            ))}
          </div>
        )}
        {pending?.length > 0 && type && (
          <ul className="dk-pending">
            {pending.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        <Field label="Ce s-a modificat (apare în istoricul reviziilor)">
          <Textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            rows={2}
            autoFocus
            placeholder="ex. Actualizarea rapoartelor de încercări"
          />
        </Field>
        <div className="dk-dialog-actions">
          <Button variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button disabled={busy || !desc.trim() || !types.length} onClick={go}>
            <FileCheckIcon /> Emite
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ——— Editorul șablonului (revizia generală) ——————————————————————————————————————————————————————————————

export function TemplateEditor({ catId, type, onClose }) {
  let { boot, reload } = useDocs(),
    cat = boot.categories.find((c) => c.id === catId),
    info = cat.typeInfo[type],
    dossiers = boot.dossiers.filter((d) => d.cat === catId),
    [sample, setSample] = React.useState(dossiers[0]?.id || ''),
    [tpl, setTpl] = React.useState(null),
    [model, setModel] = React.useState(null),
    [selected, setSelected] = React.useState(null),
    [draft, setDraft] = React.useState(null),
    [saving, setSaving] = React.useState(''),
    [approve, setApprove] = React.useState(false),
    metaTimer = React.useRef(null),
    canEdit = boot.me.can.edit,
    labelOf = React.useCallback((k) => placeholderLabel(k, cat, boot), [cat, boot]);
  let loadTpl = React.useCallback(async () => {
    let r = await run(() => docApi('template?cat=' + catId + '&type=' + type));
    r && setTpl(r);
  }, [catId, type]);
  let loadModel = React.useCallback(async () => {
    let r = await run(() =>
      docApi(
        'template/model?cat=' +
          catId +
          '&type=' +
          type +
          (sample ? '&productId=' + encodeURIComponent(sample) : ''),
      ),
    );
    r && setModel(r.model);
  }, [catId, type, sample]);
  React.useEffect(() => {
    loadTpl();
  }, [loadTpl]);
  React.useEffect(() => {
    loadModel();
  }, [loadModel, tpl]);
  React.useEffect(() => {
    let b = tpl?.live.blocks.find((x) => x.id === selected);
    setDraft(b ? structuredClone(b) : null);
  }, [selected, tpl]);
  if (!tpl || !model) return <div className="ach-loading" aria-busy="true" />;
  let live = tpl.live,
    approved = tpl.approved,
    changed = JSON.stringify(live) !== JSON.stringify(approved),
    rawOf = (k) => String(model.values['_' + k] ?? ''),
    blocks = live.blocks.map((b) => {
      let off = Object.entries(b.when || {}).find(([k, vals]) => !vals.includes(rawOf(k)));
      return off
        ? {
            ...b,
            _off:
              'Doar pentru ' + off[0] + ' = ' + b.when[off[0]].join(' / ') + ' (nu apare la produsul ales)',
          }
        : b;
    }),
    apBlocks = Object.fromEntries(approved.blocks.map((b) => [b.id, JSON.stringify(b)])),
    ctx = {
      model,
      values: model.values,
      numbered: model.numbered,
      drawingUrl: 'api/ppwr/drawing?' + (sample ? 'productId=' + encodeURIComponent(sample) : 'cat=' + catId),
      markOf: (b) => {
        let clean = { ...b };
        delete clean._off;
        return !apBlocks[b.id]
          ? { kind: 'template', label: 'nou în ciornă', title: 'Bloc nou, neaprobat încă' }
          : apBlocks[b.id] !== JSON.stringify(clean)
            ? {
                kind: 'template',
                label: 'modificat în ciornă',
                title: 'Diferit de revizia aprobată ' + tpl.revisions[0].rev,
              }
            : null;
      },
    };
  async function persist(next, meta) {
    setSaving('Se salvează…');
    let r = await run(() =>
      docApi('template/save', { cat: catId, type, blocks: next, meta: meta ?? undefined }),
    );
    setSaving(r ? 'Ciornă salvată' : '');
    r && (await loadTpl());
    return r;
  }
  let strip = (b) => {
      let c = { ...b };
      delete c._off;
      delete c.source;
      return c;
    },
    replace = async (id, nb) => {
      let next = live.blocks.map((b) => (b.id === id ? strip(nb) : b));
      (await persist(next)) && setSelected(null);
    },
    move = (id, d) => {
      let i = live.blocks.findIndex((b) => b.id === id),
        j = i + d;
      if (j < 0 || j >= live.blocks.length) return;
      let next = [...live.blocks];
      [next[i], next[j]] = [next[j], next[i]];
      persist(next);
    },
    remove = (id) => {
      if (
        !window.confirm('Ștergeți blocul din șablon? La aprobare dispare din toate documentele categoriei.')
      )
        return;
      persist(live.blocks.filter((b) => b.id !== id)).then((r) => r && setSelected(null));
    },
    add = (afterId, nb) => {
      let i = live.blocks.findIndex((b) => b.id === afterId),
        next = [...live.blocks];
      next.splice(i + 1, 0, nb);
      persist(next).then((r) => r && setSelected(nb.id));
    };
  let onMeta = (k, v) => {
    clearTimeout(metaTimer.current);
    metaTimer.current = setTimeout(() => persist(live.blocks, { ...pickMeta(live), [k]: v }), 700);
  };
  let tools = (b) => (
    <div className="dk-editing">
      <div className="dk-toolbar" role="toolbar" aria-label="Editare bloc">
        <span className="dk-tool-kind">{TYPE_LABEL[b.t]}</span>
        <button
          type="button"
          className="dk-tool"
          onMouseDown={(e) => e.preventDefault()}
          onClick={boldNow}
          title="Îngroșat (titluri și puncte speciale)"
        >
          <BoldIcon size={13} />
        </button>
        {b.t !== 'auto' && (
          <button type="button" className="dk-tool primary" onClick={() => replace(b.id, draft)}>
            <CheckIcon size={13} /> Salvează ciorna
          </button>
        )}
        <button type="button" className="dk-tool" onClick={() => setSelected(null)}>
          Renunță
        </button>
        <button
          type="button"
          className="dk-tool"
          onClick={() => move(b.id, -1)}
          aria-label="Mută mai sus"
          title="Mută mai sus"
        >
          <ArrowUpIcon size={13} />
        </button>
        <button
          type="button"
          className="dk-tool"
          onClick={() => move(b.id, 1)}
          aria-label="Mută mai jos"
          title="Mută mai jos"
        >
          <ArrowDownIcon size={13} />
        </button>
        <AddMenu layout={live.layout || 'document'} onAdd={(nb) => add(b.id, nb)} />
        <button type="button" className="dk-tool danger" onClick={() => remove(b.id)}>
          <XIcon size={13} /> Șterge
        </button>
      </div>
      {draft && (
        <BlockForm
          draft={draft}
          setDraft={setDraft}
          labelOf={labelOf}
          onSave={() => replace(b.id, draft)}
          onCancel={() => setSelected(null)}
        />
      )}
    </div>
  );
  return (
    <div className="dk-editor">
      <div className="dk-editor-bar">
        <button type="button" className="rec-back" onClick={onClose}>
          <ArrowLeftIcon size={16} /> Înapoi la șabloane
        </button>
        <div className="dk-editor-title">
          <b>
            Șablon · {info.name} · {cat.name}
          </b>
          <span>
            Revizia aprobată {tpl.revisions[0].rev} · {changed ? 'ciornă cu modificări' : 'fără modificări'}
            {saving ? ' · ' + saving : ''}
          </span>
        </div>
        <a
          className="rec-btn neutral"
          href={
            'api/ppwr/template/preview?cat=' +
            catId +
            '&type=' +
            type +
            (sample ? '&productId=' + encodeURIComponent(sample) : '')
          }
          target="_blank"
          rel="noopener"
        >
          <EyeIcon size={14} /> PDF ciornă
        </a>
        {canEdit && (
          <button
            type="button"
            className="rec-btn brand"
            disabled={!changed}
            onClick={() => setApprove(true)}
          >
            <FileCheckIcon size={14} /> Aprobă revizia generală
          </button>
        )}
      </div>
      <div className="dk-editor-main">
        <Paper
          model={{ ...model, title: live.title }}
          blocks={blocks}
          values={model.values}
          ctx={ctx}
          edit={canEdit}
          selected={selected}
          setSelected={setSelected}
          renderTools={tools}
          meta={pickMeta(live)}
          onMeta={canEdit ? onMeta : null}
          labelOf={labelOf}
        />
        <aside className="dk-side">
          <section>
            <h3>Revizie generală</h3>
            <p className="dk-hint">
              Șablonul se aplică tuturor produselor din „{cat.name}”. La aprobare, fiecare document emis
              primește o revizie nouă ({tpl.documents} {tpl.documents === 1 ? 'document' : 'documente'}), iar
              variantele clienților își păstrează modificările peste noua revizie.
            </p>
            <Field label="Previzualizare pe produsul">
              <select
                className="native-choice"
                value={sample}
                onChange={(e) => setSample(e.target.value)}
                aria-label="Produsul pentru previzualizare"
              >
                <option value="">Exemplu (date model)</option>
                {dossiers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.codes[type]} · {d.name}
                  </option>
                ))}
              </select>
            </Field>
            {changed && canEdit && (
              <button
                type="button"
                className="dk-link"
                onClick={() =>
                  window.confirm(
                    'Renunțați la toate modificările din ciornă? Șablonul revine la revizia aprobată.',
                  ) &&
                  run(() => docApi('template/discard', { cat: catId, type }), 'Ciorna a fost ștearsă.').then(
                    (r) => r && loadTpl(),
                  )
                }
              >
                <RotateCcwIcon size={12} /> Renunță la ciornă
              </button>
            )}
          </section>
          {canEdit && (
            <section>
              <h3>Câmpuri automate</h3>
              <FieldPalette cat={cat} boot={boot} />
            </section>
          )}
          <section>
            <h3>Reviziile șablonului</h3>
            <ol className="dk-revs">
              {tpl.revisions.map((r) => (
                <li key={r.rev}>
                  <b>Rev. {r.rev}</b>
                  <span>
                    {dateRo(r.date)} · {r.by?.name}
                  </span>
                  <small>{r.desc}</small>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
      {approve && (
        <ApproveDialog
          info={info}
          cat={cat}
          tpl={tpl}
          onClose={() => setApprove(false)}
          onDone={async (r) => {
            setApprove(false);
            await loadTpl();
            await reload();
            toast.success(
              'Revizia generală ' +
                r.rev +
                ' a fost aprobată: ' +
                r.documents +
                (r.documents === 1 ? ' document emis' : ' documente emise') +
                (r.clientVariants ? ', ' + r.clientVariants + ' variante de client preluate' : '') +
                '.',
            );
          }}
          catId={catId}
          type={type}
        />
      )}
    </div>
  );
}

function pickMeta(live) {
  let out = {};
  for (let k of ['title', 'subtitle', 'footer', 'site']) k in live && (out[k] = live[k]);
  return out;
}

function ApproveDialog({ info, cat, tpl, catId, type, onClose, onDone }) {
  let [desc, setDesc] = React.useState(''),
    [busy, setBusy] = React.useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="dk-dialog">
        <DialogHeader>
          <DialogTitle>Aprobă revizia generală {tpl.revisions[0].rev + 1}</DialogTitle>
          <DialogDescription>
            {info.name} · {cat.name}. Se emit revizii noi pentru {tpl.documents}{' '}
            {tpl.documents === 1 ? 'document' : 'documente'} (toți clienții, inclusiv variantele lor
            speciale). Documentele noi apar imediat în portal.
          </DialogDescription>
        </DialogHeader>
        <Field label="Ce s-a modificat (apare în istoricul reviziilor fiecărui document)">
          <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} autoFocus />
        </Field>
        <div className="dk-dialog-actions">
          <Button variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button
            disabled={busy || !desc.trim()}
            onClick={async () => {
              setBusy(true);
              let r = await run(() => docApi('template/issue', { cat: catId, type, desc }));
              setBusy(false);
              r && onDone(r);
            }}
          >
            <FileCheckIcon /> Aprobă și emite
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { Img, ImageField };

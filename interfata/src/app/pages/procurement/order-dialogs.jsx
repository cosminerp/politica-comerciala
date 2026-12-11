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
import { CheckboxField, Field, Input, Textarea } from '../../components/ui/form-controls';
import { CopyIcon, MailIcon, SendIcon } from '../../icons';
import { achApi, fmt, numInput, parseNum, qtyKind, today, unitLabel, useAch } from './ach-common';
import { weekday, weekdayDate } from '../../../lib/packs';

// Dialogurile din fișa comenzii: motiv (respingere, anulare, închidere), trimitere la furnizor,
// confirmarea furnizorului introdusă de achiziții, recepția (pe document: aviz, factură, CMR).

export function Shell({ open, onClose, title, description, children, wide }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={'ach-dialog' + (wide ? ' wide' : '')}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function ReasonDialog({
  open,
  onClose,
  title,
  description,
  label,
  required = true,
  confirm,
  tone,
  onSubmit,
}) {
  let [text, setText] = React.useState(''),
    [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    open && setText('');
  }, [open]);
  return (
    <Shell open={open} onClose={onClose} title={title} description={description}>
      <form
        className="ach-dialog-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (required && !text.trim()) return toast.error('Completează: ' + label.toLowerCase() + '.');
          setBusy(true);
          (await onSubmit(text.trim())) && onClose();
          setBusy(false);
        }}
      >
        <Field label={label}>
          <Textarea rows={3} value={text} autoFocus onChange={(e) => setText(e.target.value)} />
        </Field>
        <div className="ach-dialog-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit" variant={tone === 'danger' ? 'destructive' : 'default'} disabled={busy}>
            {confirm}
          </Button>
        </div>
      </form>
    </Shell>
  );
}

/** Textul e-mailului: comanda, încărcarea / descărcarea și cererea de confirmare (se poate modifica înainte de trimitere). */
export function defaultMessage(o, boot) {
  let same = o.loadingDate && o.requestedDate && o.loadingDate === o.requestedDate,
    load = o.loadingDate ? ' cu încărcare ' + weekdayDate(o.loadingDate) : '',
    unload = o.requestedDate
      ? (load ? ' și' : ' cu') +
        ' descărcare ' +
        (same ? 'tot ' + weekday(o.requestedDate) : weekdayDate(o.requestedDate))
      : '';
  return (
    'Bună ziua,\n\nVă transmitem comanda ' +
    o.number +
    load +
    unload +
    '.' +
    (o.unloadWindow ? '\n' + o.unloadWindow.replace(/\.$/, '') + '.' : '') +
    '\nVă rugăm să ne confirmați comanda (cantitățile, prețurile și disponibilitatea pe fiecare poziție) din linkul de mai jos.\n\nMulțumim,\n' +
    (boot.me.name ? boot.me.name + '\n' : '') +
    boot.cfg.company
  );
}

export function SendDialog({ open, onClose, data, onDone }) {
  let { boot } = useAch(),
    o = data.order,
    s = data.supplier,
    defaults = () =>
      [
        o.contactEmail,
        ...data.contacts.filter((c) => c.getsOrders && c.email).map((c) => c.email),
        s.email,
      ].filter(Boolean),
    [mode, setMode] = React.useState(boot.mail ? 'email' : 'manual'),
    [to, setTo] = React.useState(''),
    [cc, setCc] = React.useState(''),
    [ccMe, setCcMe] = React.useState(true),
    [message, setMessage] = React.useState(''),
    [note, setNote] = React.useState(''),
    [link, setLink] = React.useState(data.link || ''),
    [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    setTo([...new Set(defaults())].join(', '));
    setCc('');
    setMessage(defaultMessage(o, boot));
    setMode(boot.mail ? 'email' : 'manual');
    setLink(data.link || '');
  }, [open]);
  let list = (v) =>
    v
      .split(/[,;\s]+/)
      .map((x) => x.trim())
      .filter(Boolean);
  async function copyLink() {
    let r = link
      ? { link }
      : await achApi('order/' + o.id + '/link', {}).catch((e) => (toast.error(e.message), null));
    if (!r) return;
    setLink(r.link);
    try {
      await navigator.clipboard.writeText(r.link);
      toast.success('Linkul comenzii a fost copiat.');
    } catch {
      toast.info('Selectează și copiază linkul de mai jos.');
    }
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      let r =
        mode === 'email'
          ? await achApi('order/' + o.id + '/send', { mode, to: list(to), cc: list(cc), ccMe, message })
          : o.status === 'aprobata'
            ? await achApi('order/' + o.id + '/link', { markSent: true, sentNote: note || 'trimisă manual' })
            : await achApi('order/' + o.id + '/send', {
                mode: 'manual',
                sentNote: note || 'retrimisă manual',
              });
      toast.success(
        mode === 'email'
          ? 'Comanda a fost trimisă pe e-mail, cu PDF-ul atașat.'
          : 'Comanda este marcată ca trimisă.',
      );
      setLink(r.link);
      onDone();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Shell
      open={open}
      onClose={onClose}
      wide
      title={'Trimite comanda ' + o.number}
      description="Furnizorul primește PDF-ul și linkul de confirmare. Din link vede comanda și o confirmă fără cont."
    >
      <form className="ach-dialog-form" onSubmit={submit}>
        <div className="ach-segmented" role="radiogroup" aria-label="Mod de trimitere">
          <button type="button" role="radio" aria-checked={mode === 'email'} onClick={() => setMode('email')}>
            <MailIcon size={15} /> E-mail cu PDF
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'manual'}
            onClick={() => setMode('manual')}
          >
            <CopyIcon size={15} /> Link copiat (WhatsApp, e-mailul meu)
          </button>
        </div>
        {mode === 'email' ? (
          <>
            {!boot.mail && (
              <p className="ach-warn">
                E-mailul nu este configurat (E-mail & documente). Folosește varianta cu linkul.
              </p>
            )}
            <div className="ach-form-grid two">
              <Field label="Către">
                <Input
                  data-kind="emails"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="adresa furnizorului"
                />
              </Field>
              <Field label="Copie (opțional)">
                <Input data-kind="emails" value={cc} onChange={(e) => setCc(e.target.value)} />
              </Field>
            </div>
            <Field label="Mesaj">
              <Textarea rows={6} value={message} onChange={(e) => setMessage(e.target.value)} />
            </Field>
            <CheckboxField checked={ccMe} onChange={setCcMe}>
              Primesc și eu o copie (adresa mea din Echipă & acces)
            </CheckboxField>
          </>
        ) : (
          <>
            <div className="ach-link-box">
              <Input
                readOnly
                value={link || 'Linkul se generează la copiere'}
                onFocus={(e) => e.target.select()}
                aria-label="Linkul comenzii"
              />
              <Button type="button" variant="outline" onClick={copyLink}>
                <CopyIcon size={15} /> Copiază linkul
              </Button>
            </div>
            <Field label="Cum ai trimis comanda (pentru istoric)">
              <Input
                value={note}
                placeholder="ex. WhatsApp către Mihai"
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
          </>
        )}
        <div className="ach-dialog-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit" disabled={busy || (mode === 'email' && !boot.mail)}>
            <SendIcon size={15} /> {mode === 'email' ? 'Trimite e-mailul' : 'Marchează ca trimisă'}
          </Button>
        </div>
      </form>
    </Shell>
  );
}

var factor = (l) => (l.unitPrice > 0 ? l.dispPrice / l.unitPrice : 1);

export function ConfirmDialog({ open, onClose, data, onDone }) {
  let o = data.order,
    [rows, setRows] = React.useState({}),
    [head, setHead] = React.useState({ name: '', note: '', date: '' }),
    [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    setRows(
      Object.fromEntries(
        data.lines.map((l) => [
          l.id,
          {
            qty: numInput(l.confQty ?? l.qty, 3),
            price: numInput(l.confPrice != null ? l.confPrice * factor(l) : l.dispPrice),
            date: l.confDate || '',
          },
        ]),
      ),
    );
    setHead({
      name: o.confirmedByName || '',
      note: o.supplierNote || '',
      date: o.confirmedDate || o.requestedDate || '',
    });
  }, [open]);
  let set = (id, k, v) => setRows((r) => ({ ...r, [id]: { ...r[id], [k]: v } }));
  async function submit(e) {
    e.preventDefault();
    let lines = [];
    for (let l of data.lines) {
      let r = rows[l.id] || {},
        q = parseNum(r.qty),
        p = parseNum(r.price);
      if (Number.isNaN(q) || Number.isNaN(p))
        return toast.error('Verifică valorile pentru „' + l.description + '”.');
      lines.push({ id: l.id, confQty: q, confPrice: p, confDate: r.date || null });
    }
    setBusy(true);
    try {
      let r = await achApi('order/' + o.id + '/confirm', {
        lines,
        confirmedDate: head.date || null,
        confirmedByName: head.name,
        note: head.note,
      });
      toast.success(
        r.hasChanges
          ? 'Confirmarea a fost înregistrată, cu modificări de verificat.'
          : 'Confirmarea furnizorului a fost înregistrată.',
      );
      onDone();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Shell
      open={open}
      onClose={onClose}
      wide
      title="Confirmarea furnizorului"
      description="Pentru confirmările primite pe e-mail sau telefon. Diferențele de cantitate sau preț marchează comanda „cu modificări”."
    >
      <form className="ach-dialog-form" onSubmit={submit}>
        <div className="ach-confirm-grid">
          {data.lines.map((l) => (
            <div key={l.id} className="ach-confirm-line">
              <div className="ach-confirm-name">
                <b>{l.description}</b>
                <small>
                  Comandat {fmt(l.qty, 3)} {unitLabel(l.unit)} · {fmt(l.dispPrice)} {o.currency}/{l.dispPer}
                </small>
              </div>
              <Field label="Cantitate">
                <Input
                  inputMode="decimal"
                  data-kind={qtyKind(l.unit)}
                  value={rows[l.id]?.qty ?? ''}
                  onChange={(e) => set(l.id, 'qty', e.target.value)}
                />
              </Field>
              <Field label={'Preț / ' + l.dispPer}>
                <Input
                  inputMode="decimal"
                  value={rows[l.id]?.price ?? ''}
                  onChange={(e) => set(l.id, 'price', e.target.value)}
                />
              </Field>
              <Field label="Livrare">
                <Input
                  type="date"
                  value={rows[l.id]?.date ?? ''}
                  onChange={(e) => set(l.id, 'date', e.target.value)}
                />
              </Field>
            </div>
          ))}
        </div>
        <div className="ach-form-grid three">
          <Field label="Data livrării confirmate">
            <Input
              type="date"
              value={head.date}
              onChange={(e) => setHead((h) => ({ ...h, date: e.target.value }))}
            />
          </Field>
          <Field label="Confirmat de">
            <Input
              value={head.name}
              placeholder="persoana de la furnizor"
              onChange={(e) => setHead((h) => ({ ...h, name: e.target.value }))}
            />
          </Field>
          <Field label="Observațiile furnizorului">
            <Input value={head.note} onChange={(e) => setHead((h) => ({ ...h, note: e.target.value }))} />
          </Field>
        </div>
        <div className="ach-dialog-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit" disabled={busy}>
            Înregistrează confirmarea
          </Button>
        </div>
      </form>
    </Shell>
  );
}

export function ReceiptDialog({ open, onClose, data, onDone }) {
  let o = data.order,
    [doc, setDoc] = React.useState({}),
    [rows, setRows] = React.useState({}),
    [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    setDoc({ docType: 'aviz', docNumber: '', docDate: today(), receivedAt: today(), notes: '' });
    setRows(
      Object.fromEntries(
        data.lines.map((l) => [
          l.id,
          {
            qty: numInput(Math.max(0, l.qty - (l.receivedQty || 0)), 3),
            price: '',
            lot: '',
            conform: true,
            note: '',
          },
        ]),
      ),
    );
  }, [open]);
  let set = (id, k, v) => setRows((r) => ({ ...r, [id]: { ...r[id], [k]: v } }));
  async function submit(e) {
    e.preventDefault();
    let lines = [];
    for (let l of data.lines) {
      let r = rows[l.id],
        q = parseNum(r.qty),
        p = parseNum(r.price);
      if (Number.isNaN(q) || Number.isNaN(p))
        return toast.error('Verifică valorile pentru „' + l.description + '”.');
      q > 0 &&
        lines.push({
          orderLineId: l.id,
          qty: q,
          invoicePrice: p,
          lot: r.lot,
          conform: r.conform,
          note: r.note,
        });
    }
    setBusy(true);
    try {
      let r = await achApi('receipt/save', { orderId: o.id, ...doc, lines });
      toast.success(
        r.status === 'receptionata'
          ? 'Comanda este recepționată complet.'
          : r.status === 'asteapta_aprobare'
            ? 'Recepția a fost înregistrată. Starea comenzii se actualizează după decizia de reaprobare.'
            : 'Recepția a fost înregistrată.',
      );
      onDone();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  let sd = (k) => (e) => setDoc((d) => ({ ...d, [k]: e.target.value }));
  return (
    <Shell
      open={open}
      onClose={onClose}
      wide
      title={'Recepție · ' + o.number}
      description="Cantitățile primite pe documentul furnizorului. Stocul rămâne în WinMentor."
    >
      <form className="ach-dialog-form" onSubmit={submit}>
        <div className="ach-form-grid four">
          <Field label="Document">
            <select
              className="native-choice"
              value={doc.docType || 'aviz'}
              onChange={sd('docType')}
              aria-label="Tipul documentului"
            >
              <option value="aviz">Aviz</option>
              <option value="factura">Factură</option>
              <option value="cmr">CMR</option>
              <option value="altul">Alt document</option>
            </select>
          </Field>
          <Field label="Număr">
            <Input data-kind="code" value={doc.docNumber || ''} onChange={sd('docNumber')} />
          </Field>
          <Field label="Data documentului">
            <Input type="date" value={doc.docDate || ''} onChange={sd('docDate')} />
          </Field>
          <Field label="Primit pe">
            <Input type="date" value={doc.receivedAt || ''} onChange={sd('receivedAt')} />
          </Field>
        </div>
        <div className="ach-confirm-grid">
          {data.lines.map((l) => (
            <div key={l.id} className={'ach-receipt-line' + (rows[l.id]?.conform === false ? ' bad' : '')}>
              <div className="ach-confirm-name">
                <b>{l.description}</b>
                <small>
                  Comandat {fmt(l.qty, 3)} · primit {fmt(l.receivedQty || 0, 3)} {unitLabel(l.unit)} ·{' '}
                  {fmt(l.dispPrice)} {o.currency}/{l.dispPer}
                </small>
              </div>
              <Field label={'Primit (' + unitLabel(l.unit) + ')'}>
                <Input
                  inputMode="decimal"
                  data-kind={qtyKind(l.unit)}
                  value={rows[l.id]?.qty ?? ''}
                  onChange={(e) => set(l.id, 'qty', e.target.value)}
                />
              </Field>
              <Field label={'Preț facturat / ' + l.dispPer}>
                <Input
                  inputMode="decimal"
                  placeholder="opțional"
                  value={rows[l.id]?.price ?? ''}
                  onChange={(e) => set(l.id, 'price', e.target.value)}
                />
              </Field>
              <Field label="Lot">
                <Input value={rows[l.id]?.lot ?? ''} onChange={(e) => set(l.id, 'lot', e.target.value)} />
              </Field>
              <div className="ach-receipt-check">
                <CheckboxField
                  checked={rows[l.id]?.conform !== false}
                  onChange={(v) => set(l.id, 'conform', v)}
                >
                  Conform
                </CheckboxField>
                {rows[l.id]?.conform === false && (
                  <Input
                    placeholder="Ce nu este conform"
                    value={rows[l.id]?.note ?? ''}
                    onChange={(e) => set(l.id, 'note', e.target.value)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        <Field label="Observații">
          <Textarea rows={2} value={doc.notes || ''} onChange={sd('notes')} />
        </Field>
        <div className="ach-dialog-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit" disabled={busy}>
            Înregistrează recepția
          </Button>
        </div>
      </form>
    </Shell>
  );
}

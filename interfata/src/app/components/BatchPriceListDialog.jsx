import * as React from 'react';
import { toast } from 'sonner';
import { buildZipArchive } from '../lib/zip';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/button-dialog';

export function BatchPriceListDialog({ result: e, onClose: t, onOpen: n, onSave: r, busy: i, canSave: a }) {
  let [o, s] = React.useState(false),
    [c, l] = React.useState(0),
    [u, d] = React.useState([]);
  React.useEffect(() => {
    l(0);
    let t = (e?.lists || []).map((e) =>
      e.offer?.pdfBase64
        ? URL.createObjectURL(
            new Blob([Uint8Array.from(atob(e.offer.pdfBase64), (e) => e.charCodeAt(0))], {
              type: 'application/pdf',
            }),
          )
        : e.offer?.id
          ? `api/quote/${e.offer.id}/pdf`
          : '',
    );
    return (
      d(t),
      () =>
        t.forEach((e) => {
          e.startsWith('blob:') && URL.revokeObjectURL(e);
        })
    );
  }, [e]);
  let f = e?.lists || [],
    p = f[c],
    m = f.some((e) => e.offer?.id),
    h = f.some((e) => e.error);
  async function g() {
    s(true);
    try {
      let e = buildZipArchive(
          await Promise.all(
            f
              .filter((e) => e.offer)
              .map(async (e, t) => {
                let n = e.offer,
                  r;
                if (n.pdfBase64) r = Uint8Array.from(atob(n.pdfBase64), (e) => e.charCodeAt(0));
                else {
                  let t = await fetch(`api/quote/${n.id}/pdf`);
                  if (!t.ok) throw Error('PDF indisponibil pentru ' + e.segmentName);
                  r = new Uint8Array(await t.arrayBuffer());
                }
                return {
                  name: n.fileName || `${e.segment}-${n.id ? n.number : 'lista'}.pdf`,
                  bytes: r,
                };
              }),
          ),
        ),
        t = URL.createObjectURL(
          new Blob([e], {
            type: 'application/zip',
          }),
        ),
        n = document.createElement('a');
      ((n.href = t),
        (n.download = 'ELECTRIC-liste-preturi.zip'),
        n.click(),
        setTimeout(() => URL.revokeObjectURL(t), 1e3));
    } catch (e) {
      toast.error(e.message);
    } finally {
      s(false);
    }
  }
  return (
    <Dialog open={!!e} onOpenChange={(e) => !e && t()}>
      <DialogContent className="offer-dialog batch-quote-dialog">
        <DialogHeader>
          <DialogTitle>
            {m ? 'Listele de prețuri au fost salvate' : 'Verifică listele de prețuri'}
          </DialogTitle>
          <DialogDescription>
            Un document separat pentru fiecare categorie de client. Fiecare folosește politica ediției
            selectate.
          </DialogDescription>
        </DialogHeader>
        <div className="batch-list-tabs">
          {f.map((e, t) => (
            <Button key={e.segment} size="sm" variant={c === t ? 'default' : 'outline'} onClick={() => l(t)}>
              {e.segmentName}
              {e.error
                ? ' · de verificat'
                : ` · ${e.offer.lines.length} ${e.offer.lines.length === 1 ? 'produs' : 'produse'}`}
            </Button>
          ))}
        </div>
        {p?.error ? (
          <p className="warning-block">{p.error}</p>
        ) : (
          p?.offer && (
            <>
              <div className="offer-meta">
                <span>{p.offer.countyName}</span>
                <span>{p.offer.segmentName}</span>
                <span>{p.offer.deliveryName}</span>
                <span>{p.offer.editionName}</span>
              </div>
              {u[c] && (
                <iframe
                  title={'PDF ' + p.segmentName}
                  className="pdf-preview"
                  src={u[c] + '#toolbar=0&navpanes=0'}
                />
              )}
            </>
          )
        )}
        <DialogFooter>
          <Button variant="outline" disabled={o || h} onClick={g}>
            {o ? 'Pregătesc arhiva…' : 'Descarcă toate (ZIP)'}
          </Button>
          <Button variant="outline" onClick={t}>
            Înapoi la selecție
          </Button>
          {p?.offer && (
            <Button variant="outline" asChild={true}>
              <a
                href={u[c]}
                target="_blank"
                rel="noreferrer"
                download={
                  p.offer.fileName || (p.offer.id ? p.offer.number + '.pdf' : 'Lista-' + p.segment + '.pdf')
                }
              >
                {'Descarcă PDF · '}
                {p.segmentName}
              </a>
            </Button>
          )}
          {m && p?.offer && <Button onClick={() => n(p.offer)}>Deschide / trimite lista</Button>}
          {!m && (
            <Button disabled={i || h || !a} onClick={r}>
              {'Salvează toate cele '}
              {f.length}
              {' liste'}
            </Button>
          )}
        </DialogFooter>
        {h && (
          <p className="help-text">
            Rezolvă categoria indicată sau elimin-o din selecție. Lotul se salvează integral, fără liste
            parțiale.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

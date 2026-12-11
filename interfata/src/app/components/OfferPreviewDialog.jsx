import * as React from 'react';
import { toast } from 'sonner';
import {
  ActivityIcon,
  CircleCheckIcon,
  CopyIcon,
  DownloadIcon,
  LoaderCircleIcon,
  MailIcon,
  PaperclipIcon,
  SendIcon,
  Trash2Icon,
} from '../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/button-dialog';
import { apiRequest, formatLei } from '../lib/format';
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/alert-checkbox-table';
import { Field, Input, Textarea } from './ui/form-controls';
import { randomId } from '../pages/SalesWizard';
import { formatDeliveryAddress } from '../lib/quote-details';

// 2.14.0: agentul vede implicit doar documentul (PDF); evoluția prețurilor față de oferta anterioară se deschide
// cu butonul „Evoluția prețurilor”. Administratorul o vede direct și poate șterge oferta.
export function OfferPreviewDialog({
  offer: e,
  onClose: t,
  onRevise: n,
  onConfirm,
  isAdmin = false,
  onDelete,
}) {
  let [showEvo, setShowEvo] = React.useState(false),
    [r, i] = React.useState(''),
    [a, o] = React.useState(false),
    [s, c] = React.useState(false),
    [l, u] = React.useState(false),
    [d, f] = React.useState(false),
    [p, m] = React.useState(false),
    [h, g] = React.useState({
      to: '',
      subject: '',
      message: '',
    }),
    v = React.useRef('');
  React.useEffect(() => {
    if (e) {
      if (
        (f(false),
        setShowEvo(false),
        m(false),
        (v.current = ''),
        g({
          to: '',
          subject: `ELECTRIC SRL · ${e.title} · ${e.number}`,
          message: `Bună ziua,\n\nVă transmitem atașat ${e.documentVersion >= 5 ? 'lista de prețuri' : 'oferta solicitată'}${e.customer ? ' pentru ' + e.customer : ''}.\n\n${e.documentVersion >= 3 ? (e.delivery === 'exw' ? 'Ridicare de la fabrica ELECTRIC SRL din Focșani. Transportul nu este inclus.' : 'Transportul este inclus până la ' + formatDeliveryAddress(e) + '.') + '\n\n' : ''}${e.documentVersion >= 7 ? '' : `Oferta este valabilă până la ${new Date(e.validUntil).toLocaleDateString('ro-RO')}. `}Pentru detalii sau ajustarea selecției de produse, ne puteți răspunde la acest mesaj.\n\nCu stimă,\nEchipa ELECTRIC SRL`,
        }),
        e.pdfBase64)
      ) {
        let t = Uint8Array.from(atob(e.pdfBase64), (e) => e.charCodeAt(0)),
          n = URL.createObjectURL(
            new Blob([t], {
              type: 'application/pdf',
            }),
          );
        return (i(n), () => URL.revokeObjectURL(n));
      }
      i('');
    }
  }, [e]);
  let y = e?.preview ? r : e ? `api/quote/${e.id}/pdf` : '';
  async function b(t) {
    u(true);
    try {
      v.current ||= randomId();
      let n = {
        ...h,
        requestKey: v.current,
        confirm: p,
      };
      if (t)
        (await apiRequest(`quote/${e.id}/email`, n),
          f(true),
          toast.success('E-mailul a fost acceptat de serviciul de trimitere.'));
      else {
        let t = await fetch(`api/quote/${e.id}/eml`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(n),
        });
        if (!t.ok) {
          let e = await t.json();
          throw Error(e.error);
        }
        let r = URL.createObjectURL(await t.blob()),
          i = document.createElement('a');
        ((i.href = r),
          (i.download = e.fileName ? e.fileName.replace(/\.pdf$/, '.eml') : e.number + '.eml'),
          i.click(),
          setTimeout(() => URL.revokeObjectURL(r), 1e3),
          toast.success('E-mailul cu PDF atașat a fost descărcat.'));
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      u(false);
    }
  }
  let x = (e, t) => {
    (g((n) => ({
      ...n,
      [e]: t,
    })),
      (v.current = ''),
      f(false),
      m(false));
  };
  return (
    <>
      <Dialog open={!!e} onOpenChange={(e) => !e && t()}>
        <DialogContent className="offer-dialog">
          <DialogHeader>
            <DialogTitle>
              {e?.preview
                ? e.documentVersion >= 5
                  ? 'Previzualizare listă de prețuri'
                  : 'Previzualizare ofertă'
                : e?.title}
            </DialogTitle>
            <DialogDescription>
              {e?.number}
              {' · '}
              {e?.customer || 'Listă de prețuri'}
              {' · '}
              {e?.editionName}
            </DialogDescription>
          </DialogHeader>
          {e && (
            <>
              <div className="offer-meta">
                <span>{e.countyName}</span>
                <span>{e.segmentName}</span>
                <span>{e.deliveryName}</span>
                {e.documentVersion >= 3 && <span>{formatDeliveryAddress(e)}</span>}
                <span>
                  {e.documentVersion >= 5
                    ? `${e.lines.length} ${e.lines.length === 1 ? 'poziție' : 'poziții'} · prețuri unitare`
                    : formatLei(e.totalGross, 2) + ' cu TVA'}
                </span>
              </div>
              {e.historicalEdition && (
                <p className="info-note">Ofertă emisă conform unei ediții istorice selectate explicit.</p>
              )}
              {e.lines?.some((e) => e.comparison) &&
                (isAdmin ? (
                  <details className="saved-comparison" open={!!e.previousOfferNumber}>
                    <summary>
                      {e.previousOfferNumber
                        ? 'Evoluția prețurilor față de lista anterioară'
                        : 'Comparația cu oferta sursă · uz intern'}
                    </summary>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Produs</TableHead>
                          <TableHead>Preț vechi net</TableHead>
                          <TableHead>Preț ELECTRIC net</TableHead>
                          <TableHead>Diferență</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {e.lines
                          .filter((e) => e.comparison)
                          .map((e) => (
                            <TableRow key={e.id}>
                              <TableCell>
                                {e.name}
                                <small className="cell-small">
                                  {'Sursă: '}
                                  {e.comparison.source.name}
                                  {' · / '}
                                  {e.unit}
                                </small>
                              </TableCell>
                              <TableCell>
                                {e.comparison.oldNet == null
                                  ? 'Necomparabil'
                                  : formatLei(e.comparison.oldNet)}
                              </TableCell>
                              <TableCell>{formatLei(e.comparison.newNet)}</TableCell>
                              <TableCell>
                                {e.comparison.difference == null
                                  ? e.comparison.issue
                                  : formatLei(e.comparison.difference)}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                    <p className="help-text">
                      {e.previousOfferNumber
                        ? 'Uz intern: prețurile anterioare nu apar în documentul clientului. Clientul le vede în portal, la „Evoluția prețurilor”.'
                        : 'Prețurile altor furnizori rămân în istoricul intern; documentul clientului conține prețurile ELECTRIC.'}
                    </p>
                  </details>
                ) : (
                  <div className="saved-comparison-toggle">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={showEvo}
                      data-evolution-toggle
                      onClick={() => setShowEvo((v) => !v)}
                    >
                      <ActivityIcon size={14} />
                      {showEvo
                        ? 'Ascunde evoluția prețurilor'
                        : e.previousOfferNumber
                          ? 'Evoluția prețurilor'
                          : 'Comparația cu oferta sursă'}
                    </Button>
                    {showEvo && (
                      <div className="saved-comparison" data-evolution>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Produs</TableHead>
                              <TableHead>Preț vechi net</TableHead>
                              <TableHead>Preț ELECTRIC net</TableHead>
                              <TableHead>Diferență</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {e.lines
                              .filter((e) => e.comparison)
                              .map((e) => (
                                <TableRow key={e.id}>
                                  <TableCell>
                                    {e.name}
                                    <small className="cell-small">
                                      {'Sursă: '}
                                      {e.comparison.source.name}
                                      {' · / '}
                                      {e.unit}
                                    </small>
                                  </TableCell>
                                  <TableCell>
                                    {e.comparison.oldNet == null
                                      ? 'Necomparabil'
                                      : formatLei(e.comparison.oldNet)}
                                  </TableCell>
                                  <TableCell>{formatLei(e.comparison.newNet)}</TableCell>
                                  <TableCell>
                                    {e.comparison.difference == null
                                      ? e.comparison.issue
                                      : formatLei(e.comparison.difference)}
                                  </TableCell>
                                </TableRow>
                              ))}
                          </TableBody>
                        </Table>
                        <p className="help-text">
                          {e.previousOfferNumber
                            ? 'Uz intern: prețurile anterioare nu apar în documentul clientului. Clientul le vede în portal, la „Evoluția prețurilor”.'
                            : 'Prețurile altor furnizori rămân în istoricul intern; documentul clientului conține prețurile ELECTRIC.'}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              {e.preview && <p className="preview-note">Documentul intră în istoric după salvare.</p>}
              {e.pdfLayout && e.pdfLayout.fontPt < 5.5 && (
                <p className="info-note">
                  {'Toate cele '}
                  {e.pdfLayout.rows}
                  {' poziții încap pe o pagină, dar textul are doar '}
                  {String(e.pdfLayout.fontPt).replace('.', ',')}
                  {' pt. Pentru un document ușor de citit, împarte oferta în mai multe liste.'}
                </p>
              )}
              {e.lines?.some((l) => l.minimum) && (
                <p className="help-text">
                  {'Minime de fabricație verificate: '}
                  {e.lines
                    .filter((l) => l.minimum)
                    .map((l) => l.name + ' — ' + l.minimum.text.replace('Comandă minimă: ', ''))
                    .join('; ')}
                </p>
              )}
              {e.orders?.length > 0 && (
                <p className="info-note">
                  {e.orders.length === 1 ? 'Comandă confirmată' : e.orders.length + ' comenzi confirmate'}
                  {': '}
                  {e.orders.map((o) => new Date(o.createdAt).toLocaleDateString('ro-RO')).join(', ')}
                </p>
              )}
              {y ? (
                <iframe
                  title="Previzualizare PDF ofertă"
                  className="pdf-preview"
                  src={y + '#toolbar=0&navpanes=0'}
                />
              ) : (
                <div className="loading-state">
                  <LoaderCircleIcon className="spin" />
                  Se pregătește documentul…
                </div>
              )}
              <p className="help-text">
                Dacă previzualizarea nu apare pe dispozitivul tău, deschide sau descarcă PDF-ul.
              </p>
              <DialogFooter>
                {!e.preview && (
                  <Button variant="outline" onClick={() => n(e)}>
                    <CopyIcon />
                    Reofertează cu ediția activă
                  </Button>
                )}
                {!e.preview && e.customer && onConfirm && (
                  <Button variant="outline" onClick={() => onConfirm(e)}>
                    <CircleCheckIcon />
                    Confirmă comanda
                  </Button>
                )}
                <Button variant="outline" asChild={true}>
                  <a href={y} target="_blank" rel="noreferrer">
                    Deschide PDF
                  </a>
                </Button>
                <Button variant="outline" asChild={true}>
                  <a
                    href={e.preview ? y : `api/quote/${e.id}/pdf?download=1`}
                    download={e.fileName || e.number + '.pdf'}
                  >
                    <DownloadIcon />
                    Descarcă PDF
                  </a>
                </Button>
                {!e.preview && isAdmin && onDelete && (
                  <Button variant="outline" className="danger-outline" onClick={() => onDelete(e)}>
                    <Trash2Icon />
                    Șterge oferta
                  </Button>
                )}
                {!e.preview && (
                  <Button
                    onClick={async () => {
                      try {
                        (c((await apiRequest('email/settings')).configured), o(true));
                      } catch (e) {
                        toast.error(e.message);
                      }
                    }}
                  >
                    <MailIcon />
                    Trimite prin e-mail
                  </Button>
                )}
              </DialogFooter>
              {e.deliveries?.length > 0 && (
                <p className="help-text">
                  {'Ultima încercare: '}
                  {e.deliveries[0].recipient}
                  {' · '}
                  {e.deliveries[0].status === 'accepted'
                    ? 'acceptată de serviciul de e-mail'
                    : e.deliveries[0].status === 'failed'
                      ? 'respinsă'
                      : e.deliveries[0].status === 'uncertain'
                        ? 'neconfirmată · administratorul trebuie să verifice jurnalul SMTP'
                        : 'în așteptarea confirmării'}
                </p>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={a} onOpenChange={o}>
        <DialogContent className="offer-dialog">
          <DialogHeader>
            <DialogTitle>Trimite oferta prin e-mail</DialogTitle>
            <DialogDescription>
              Verifică destinatarul, mesajul și PDF-ul înainte de trimitere.
            </DialogDescription>
          </DialogHeader>
          <div className="email-compose">
            <div>
              <Field label="Către">
                <Input
                  type="email"
                  placeholder="client@firma.ro"
                  value={h.to}
                  onChange={(e) => x('to', e.target.value)}
                />
              </Field>
              <Field label="Subiect">
                <Input value={h.subject} onChange={(e) => x('subject', e.target.value)} />
              </Field>
              <Field label="Mesaj">
                <Textarea rows={10} value={h.message} onChange={(e) => x('message', e.target.value)} />
              </Field>
              <label className="check-label">
                <Checkbox checked={p} onCheckedChange={(e) => m(e === true)} />
                Am verificat destinatarul și oferta atașată.
              </label>
            </div>
            <div>
              <div className="email-body-preview">
                <b>{h.subject}</b>
                <br />
                <br />
                {h.message}
                <div className="attachment-chip">
                  <PaperclipIcon size={16} />
                  {e?.number}.pdf
                </div>
              </div>
              {!s && (
                <div className="info-note">
                  {
                    'Trimiterea directă necesită configurarea expeditorului în „E-mail & documente”. Poți descărca acum mesajul cu PDF atașat și îl poți deschide într-o aplicație de e-mail compatibilă.'
                  }
                </div>
              )}
              {d && (
                <div className="landed-price">
                  <CircleCheckIcon />
                  <p>
                    {'Mesaj acceptat pentru trimitere către '}
                    {h.to}. Acceptarea nu confirmă livrarea în inbox.
                  </p>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={l || !h.to || !h.subject} onClick={() => b(false)}>
              <DownloadIcon />
              Descarcă e-mail (.eml)
            </Button>
            <Button disabled={!s || l || !p || !h.to || d} onClick={() => b(true)}>
              {l ? <LoaderCircleIcon className="spin" /> : <SendIcon />}Trimite oferta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

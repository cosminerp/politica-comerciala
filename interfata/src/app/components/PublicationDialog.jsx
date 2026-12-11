import * as React from 'react';
import { Button } from './ui/button-dialog';
import { apiRequest, familyNames } from '../lib/format';
import { ReofferOptions } from './RevisionDialogs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/alert-checkbox-table';

export function PublicationDialog({
  open: e,
  onClose: t,
  onReview: n,
  onPublish: r,
  edition: i,
  busy: a,
  purchasePending = 0,
  onPurchases,
}) {
  let [o, s] = React.useState(null),
    [c, l] = React.useState(''),
    [u, d] = React.useState(false),
    [f, p] = React.useState(0),
    // 2.18.0: reofertarea automată a clienților la activare (implicit: da, și pe e-mail).
    [rp, setRp] = React.useState(null),
    [opts, setOpts] = React.useState({ reoffer: true, mail: true });
  React.useEffect(() => {
    if ((setRp(null), !e || !i)) return;
    let live = true;
    apiRequest('edition/activate-preview', { id: i.id })
      .then((x) => live && setRp(x))
      .catch(() => live && setRp({ clients: [], smtp: false }));
    return () => {
      live = false;
    };
  }, [e, i?.id, i?.revision]);
  return (
    React.useEffect(() => {
      if ((d(false), s(null), l(''), !e || !i)) return;
      let t = true;
      return (
        apiRequest('edition/readiness', {
          id: i.id,
          revision: i.revision,
        })
          .then((e) => {
            t && s(e);
          })
          .catch((e) => {
            t && l(e.message);
          }),
        () => {
          t = false;
        }
      );
    }, [e, i?.id, i?.revision, f]),
    (
      <AlertDialog open={e} onOpenChange={(e) => !e && t()}>
        <AlertDialogContent className="publication-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Activează ediția pentru agenți</AlertDialogTitle>
            <AlertDialogDescription>
              Toate produsele active cu preț calculat vor fi disponibile agenților, pe toate gramajele.
              Ofertele deja emise rămân documente fixe; clienții ofertați primesc automat revizia ofertei.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {c ? (
            <div role="alert" className="warning-block">
              {c}
              <Button variant="outline" size="sm" onClick={() => p((e) => e + 1)}>
                Reîncearcă
              </Button>
            </div>
          ) : o ? (
            <>
              <div className="publication-counts">
                <div className="publication-ready">
                  <b>{o.groups?.ready ?? o.ready}</b>
                  <span>Gata de ofertare</span>
                </div>
                <div className="publication-incomplete">
                  <b>{o.groups?.invalid ?? o.invalid}</b>
                  <span>Cu date lipsă / erori</span>
                </div>
              </div>
              <p className="help-text">
                {o.groups?.active ?? o.active}
                {' produse distincte · '}
                {o.active}
                {' variante active de gramaj. '}
                {o.ready}
                {
                  ' variante sunt gata de ofertare. Un produs este disponibil când are cel puțin o variantă pregătită.'
                }
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Familie</TableHead>
                    <TableHead>Gata</TableHead>
                    <TableHead>Incomplete</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(o.familyGroups || o.families).map(([e, t]) => (
                    <TableRow key={e}>
                      <TableCell>{familyNames[e] || e}</TableCell>
                      <TableCell>{t.ready}</TableCell>
                      <TableCell>{t.invalid}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {o.ready > 0 ? (
                <p className="publication-success">
                  {o.ready === 1
                    ? 'Poți activa ediția pentru produsul pregătit.'
                    : `Poți activa ediția pentru cele ${o.ready} variante pregătite.`}
                  {o.invalid > 0 ? ' Produsele cu date lipsă apar la agenți după ce le completezi.' : ''}
                </p>
              ) : (
                <p role="alert" className="warning-block">
                  Pentru activare este necesar cel puțin un produs activ cu preț calculabil.
                </p>
              )}
              {purchasePending > 0 && (
                <p className="warning-block">
                  {purchasePending === 1
                    ? '1 preț de achiziție recalculat după materia primă nu este aprobat'
                    : purchasePending +
                      ' prețuri de achiziție recalculate după materia primă nu sunt aprobate'}
                  : la activare rămân prețurile de achiziție active de acum.{' '}
                  {onPurchases && (
                    <button type="button" className="text-link" onClick={onPurchases}>
                      Costuri de achiziție
                    </button>
                  )}
                </p>
              )}
              {o.issues.length > 0 && (
                <details className="publication-issues">
                  <summary>Vezi exemple de date lipsă</summary>
                  {o.issues.map((e) => (
                    <p key={e.id}>
                      <b>{e.name}</b>
                      <br />
                      {e.error}
                    </p>
                  ))}
                </details>
              )}
              <details className="publication-issues">
                <summary>Cum se numără produsele gata</summary>
                <p className="help-text">
                  Calcul de control: distribuitor · Vrancea · ridicare de la fabrică · 1.000 unități. La
                  ofertare prețul se calculează pentru condițiile alese pentru client.
                </p>
              </details>
            </>
          ) : (
            <p role="status">Se calculează produsele salvate…</p>
          )}
          {o?.ready > 0 && <ReofferOptions preview={rp} value={opts} onChange={setOpts} />}
          <Button variant="outline" disabled={a} onClick={n}>
            Mergi la Produse
          </Button>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={a}>Înapoi</AlertDialogCancel>
            <AlertDialogAction
              disabled={!o?.ready || a}
              onClick={(e) => {
                (e.preventDefault(), r({ reoffer: opts.reoffer, mail: opts.mail && !!rp?.smtp }));
              }}
            >
              Activează ediția
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  );
}

import { ForgotPasswordButton } from '../components/ForgotPasswordButton';
import * as React from 'react';
import { toast } from 'sonner';
import {
  ArrowRightIcon,
  CircleCheckIcon,
  DatabaseBackupIcon,
  DownloadIcon,
  LoaderCircleIcon,
  UploadIcon,
} from '../icons';
import { Button } from '../components/ui/button-dialog';
import { apiRequest } from '../lib/format';
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { FilePicker } from '../components/ui/form-controls';
import { EditionTransfer } from './edition-transfer';
import { CompleteCopy } from './complete-copy';

export var formatDateTime = (e) => new Date(e).toLocaleString('ro-RO'),
  TRANSFER_SECTIONS = [
    ['editions', 'Ediții și revizii'],
    ['offers', 'Oferte emise'],
    ['products', 'Produse'],
    ['preforms', 'Preforme'],
    ['suppliers', 'Furnizori'],
    ['machines', 'Utilaje'],
  ];
export function TransferPage({ dirty: e, onImported: t, edition, laptop = false }) {
  let [n, r] = React.useState(false),
    [i, a] = React.useState(null),
    [o, s] = React.useState(false),
    [c, l] = React.useState(''),
    [u, d] = React.useState(''),
    [f, p] = React.useState([]),
    [m, h] = React.useState(false),
    g = async () => p((await apiRequest('transfer/backups')).backups);
  React.useEffect(() => {
    g().catch((e) => d(e.message));
  }, []);
  async function v(e) {
    (r(true), d(''));
    try {
      await e();
    } catch (e) {
      d(e.message);
    } finally {
      r(false);
    }
  }
  async function y(e, t) {
    await v(async () => {
      let n = await fetch('api/' + e, {
        cache: 'no-store',
      });
      if (!n.ok) {
        let e = await n.json();
        throw Error(e.error || 'Exportul nu a reușit.');
      }
      let r = await n.blob(),
        i = URL.createObjectURL(r),
        a = document.createElement('a');
      ((a.href = i),
        (a.download = t),
        a.click(),
        setTimeout(() => URL.revokeObjectURL(i), 6e4),
        toast.success('Fișierul de export este pregătit pentru salvare.'));
    });
  }
  async function b(e) {
    (a(null),
      s(false),
      h(false),
      l(e.name),
      await v(async () => {
        if (e.size > 52428800) throw Error('Fișierul depășește limita de 50 MB.');
        let t;
        try {
          t = JSON.parse(await e.text());
        } catch {
          throw Error('Selectează fișierul .electric.json generat la export.');
        }
        a(
          await apiRequest('transfer/preview', {
            file: t,
          }),
        );
      }));
  }
  return (
    <div className="transfer-page">
      <div className="transfer-intro">
        <DatabaseBackupIcon size={26} />
        <div>
          <h2>Munca ta merge cu tine.</h2>
          <p>
            {laptop
              ? 'Ești pe laptop. Când te întorci, „Exportă copia completă” de aici și o imporți pe server.'
              : 'Pentru laptop: „Exportă copia completă” de aici și o imporți pe laptop; la întoarcere, invers.'}
          </p>
        </div>
      </div>
      {e && (
        <p className="error-banner" role="alert">
          Ai modificări nesalvate. Apasă „Salvează modificările” înainte de export sau import.
        </p>
      )}
      {/* 2.25.0: tot (date + fișiere), între server și laptop. */}
      <CompleteCopy laptop={laptop} dirty={e} />
      {/* 2.24.0: o singură ediție (politica), pentru lucru offline și înapoi. */}
      {edition && <EditionTransfer dirty={e} {...edition} />}
      <h3 className="transfer-all-title">
        Datele comerciale, fără fișiere (.electric.json, ca înainte de 2.25)
      </h3>
      <div className="transfer-grid">
        <section className="panel panel-pad">
          <h3>
            <DownloadIcon size={18} />
            1. Exportă datele
          </h3>
          <p>
            Toate edițiile, inclusiv revizia în lucru, produsele, furnizorii, tarifele, transporturile,
            ambalările, utilajele, formulele, politicile și ofertele salvate.
          </p>
          <Button
            disabled={n || e}
            onClick={() =>
              y(
                'transfer/export',
                'ELECTRIC-date-' + new Date().toISOString().replace(/[:.]/g, '-') + '.electric.json',
              )
            }
          >
            <DownloadIcon size={16} />
            Exportă toate datele
          </Button>
          <small>Fișier .electric.json · se salvează unde alegi tu.</small>
        </section>
        <section className="panel panel-pad">
          <h3>
            <UploadIcon size={18} />
            2. Importă și verifică
          </h3>
          <p>
            Alegi exportul, verifici conținutul și confirmi importul. Aplicația păstrează o copie automată a
            datelor pe care le înlocuiești.
          </p>
          <label className="transfer-file-label" htmlFor="transfer-file">
            Fișier de import
          </label>
          <FilePicker
            id="transfer-file"
            accept=".json,.electric.json,application/json"
            disabled={n || e}
            onFile={b}
          />
          <small>Maximum 50 MB. Selectarea fișierului nu modifică datele.</small>
        </section>
      </div>
      <p className="subtle-note">
        Contul cu care ești conectat și parolele existente se păstrează. Parolele și cheile API nu sunt
        incluse în export; pe o instalare nouă reconectezi serviciile AI și e-mail. Fișierul conține costurile
        și informațiile comerciale ale companiei.
      </p>
      {n && (
        <p role="status" className="transfer-progress">
          <LoaderCircleIcon className="spin" size={18} />
          Se verifică și se transferă datele…
        </p>
      )}
      {u && (
        <p className="error-banner" role="alert">
          {u}
        </p>
      )}
      {m && (
        <div className="transfer-success" role="status">
          <CircleCheckIcon size={22} />
          <div>
            <b>Import finalizat. Datele sunt salvate.</b>
            <p>
              Consultă revizia în lucru și verifică valorile dorite. Ofertele emise își păstrează prețurile de
              la emitere.
            </p>
          </div>
        </div>
      )}
      {i && (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Verifică înainte de import</h2>
              <p>
                {c}
                {' · versiunea '}
                {i.source.appVersion}
                {' · '}
                {formatDateTime(i.source.createdAt)}
              </p>
            </div>
          </div>
          <Table className="stable-table">
            <TableHeader>
              <TableRow>
                <TableHead>Conținut</TableHead>
                <TableHead>Acum în aplicație</TableHead>
                <TableHead>Din fișier</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TRANSFER_SECTIONS.map(([e, t]) => (
                <TableRow key={e}>
                  <TableCell>{t}</TableCell>
                  <TableCell>{i.current[e]}</TableCell>
                  <TableCell>
                    <b>{i.source[e]}</b>
                  </TableCell>
                </TableRow>
              ))}
              {[
                ['purchaseSuppliers', 'Achiziții · furnizori'],
                ['purchaseOrders', 'Achiziții · comenzi'],
              ].map(([e, t]) => (
                <TableRow key={e}>
                  <TableCell>{t}</TableCell>
                  <TableCell>{i.current[e] ?? 0}</TableCell>
                  <TableCell>
                    {i.source[e] == null ? (
                      <small className="cell-small">rămân neschimbate</small>
                    ) : (
                      <b>{i.source[e]}</b>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell>Ediția de lucru</TableCell>
                <TableCell>{i.current.workingName}</TableCell>
                <TableCell>{i.source.workingName}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Politica activă pentru agenți</TableCell>
                <TableCell>{i.current.activeName}</TableCell>
                <TableCell>{i.source.activeName}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <div className="panel-pad">
            <p className="subtle-note">
              Numărul produselor, preformelor, furnizorilor și utilajelor se referă la ediția de lucru. Toate
              edițiile sunt incluse.
            </p>
            <ul className="transfer-notes">
              {i.warnings.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            <label className="transfer-confirm">
              <Checkbox checked={o} disabled={n || e} onCheckedChange={(e) => s(e === true)} />
              Am verificat fișierul și doresc înlocuirea datelor comerciale cu cele din el.
            </label>
            <div className="row-actions">
              <Button
                disabled={n || e || !o}
                onClick={() =>
                  v(async () => {
                    (await apiRequest('transfer/apply', {
                      id: i.id,
                      confirm: true,
                    }),
                      a(null),
                      s(false),
                      h(true),
                      await t(),
                      await g(),
                      toast.success('Date importate. Copia anterioară este disponibilă mai jos.'));
                  })
                }
              >
                <UploadIcon size={16} />
                Importă datele verificate
              </Button>
              <Button
                variant="ghost"
                disabled={n}
                onClick={() => {
                  (a(null), s(false));
                }}
              >
                Renunță
              </Button>
            </div>
          </div>
        </section>
      )}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Copii înainte de import</h2>
            <p>Poți descărca o copie sau o poți verifica pentru revenire.</p>
          </div>
          <span className="chip">{f.length}</span>
        </div>
        {f.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Creată la</TableHead>
                <TableHead>Ediții / oferte</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {f.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{formatDateTime(t.created_at)}</TableCell>
                  <TableCell>
                    {t.summary.editions}
                    {t.summary.editions === 1 ? ' ediție · ' : ' ediții · '}
                    {t.summary.offers}
                    {t.summary.offers === 1 ? ' ofertă' : ' oferte'}
                  </TableCell>
                  <TableCell>
                    <div className="row-actions">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={n}
                        onClick={() =>
                          y(
                            'transfer/backup?id=' + t.id,
                            'ELECTRIC-copie-' + t.created_at.replace(/[:.]/g, '-') + '.electric.json',
                          )
                        }
                      >
                        <DownloadIcon size={14} />
                        Descarcă
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={n || e}
                        onClick={() =>
                          v(async () => {
                            (a(null),
                              s(false),
                              h(false),
                              l('Copie automată · ' + formatDateTime(t.created_at)),
                              a(
                                await apiRequest('transfer/preview', {
                                  backupId: t.id,
                                }),
                              ));
                          })
                        }
                      >
                        Verifică pentru restaurare
                        <ArrowRightIcon size={14} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="panel-pad muted">La primul import, copia datelor existente apare automat aici.</p>
        )}
      </section>
    </div>
  );
}

export { ForgotPasswordButton };

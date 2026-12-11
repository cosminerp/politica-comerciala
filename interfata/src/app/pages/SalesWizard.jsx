import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import * as React from 'react';
import {
  ArrowRightIcon,
  CircleCheckIcon,
  DownloadIcon,
  LoaderCircleIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
} from '../icons';
import { Button } from '../components/ui/button-dialog';
import { apiRequest, formatLei, formatNumber, segmentNames } from '../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { formatVolume } from '../engine/formula';
import {
  SALE_UNITS,
  hasWeightVariants,
  isUsualProduct,
  matchProducts,
  parseLocaleNumber,
  parseUnit,
  productBaseName,
} from '../engine/pricing';
import {
  CheckboxField,
  Field,
  FilePicker,
  Input,
  SelectField,
  Textarea,
  UnitNumberInput,
} from '../components/ui/form-controls';

export async function readImportFile(e, t = pdfWorkerUrl) {
  if (e.size > 15 * 1024 * 1024) throw Error('Fișierul poate avea maximum 15 MB.');
  let n = e.name.split('.').pop()?.toLowerCase();
  if (['xlsx', 'xls', 'csv'].includes(n || '')) {
    let t = await import('../../vendor/xlsx.mjs'),
      n = t.read(await e.arrayBuffer(), {
        type: 'array',
        cellFormula: false,
        cellHTML: false,
        cellStyles: false,
        sheetRows: 1002,
      }),
      r = n.SheetNames.map((e) => ({
        name: e,
        rows: t.utils
          .sheet_to_json(n.Sheets[e], {
            header: 1,
            defval: '',
            raw: true,
            blankrows: false,
          })
          .map((e) => e.slice(0, 60).map((e) => String(e).slice(0, 2e3))),
      }));
    if (!r.some((e) => e.rows.length)) throw Error('Fișierul nu conține celule citibile.');
    return {
      sheets: r,
      text: '',
      warning:
        'Alege foaia și coloanele. Sunt citite cel mult 1.002 rânduri și 60 de coloane / foaie; poți importa maximum 100 de poziții odată.',
    };
  }
  if (n === 'pdf') {
    let n = await import('pdfjs-dist');
    n.GlobalWorkerOptions.workerSrc = t;
    let r = n.getDocument({
        data: await e.arrayBuffer(),
        isEvalSupported: false,
        useSystemFonts: true,
      }),
      i;
    try {
      if (((i = await r.promise), i.numPages > 60)) throw Error('PDF-ul poate avea maximum 60 de pagini.');
      let e = [];
      for (let t = 1; t <= i.numPages; t++) {
        let n = await i.getPage(t),
          r = await n.getTextContent(),
          a = null,
          o = '',
          s = [];
        for (let e of r.items) {
          if (!('str' in e)) continue;
          let t = e.transform[5];
          (a !== null && Math.abs(t - a) > 3 && o && (s.push(o), (o = '')),
            (o += (o ? '\t' : '') + e.str),
            (a = t),
            e.hasEOL && (s.push(o), (o = ''), (a = null)));
        }
        (o && s.push(o), e.push(s.join('\n')), n.cleanup());
      }
      let t = e.join('\n\n');
      if (t.trim().length < 15)
        throw Error(
          'PDF-ul nu conține text lizibil. Pentru un document scanat folosește o versiune cu text recunoscut (OCR), Excel sau introdu manual pozițiile.',
        );
      if (t.length > 6e4) throw Error('Textul depășește limita de 60.000 de caractere. Împarte documentul.');
      return {
        sheets: [],
        text: t,
        warning:
          'Verifică textul extras: coloanele PDF pot necesita corectare. Fără AI conectat, separă câte un produs pe rând și completează câmpurile la verificare.',
      };
    } finally {
      await r.destroy();
    }
  }
  throw Error('Alege un fișier Excel (.xlsx / .xls), CSV sau PDF.');
}
export function mapSheetRows(e, t, n) {
  if (n.description < 0) throw Error('Alege coloana cu denumirea produselor.');
  let r = e.slice(t + 1).filter((e) => e[n.description]?.trim());
  if (r.length > 100) throw Error('Sunt peste 100 de poziții. Împarte lista înainte de import.');
  return r.map((e) => {
    let t = (t) => (t >= 0 && e[t]) || '';
    return {
      description: t(n.description),
      quantity: parseLocaleNumber(t(n.quantity)),
      unit: parseUnit(t(n.unit)),
      oldPrice: parseLocaleNumber(t(n.oldPrice)),
      oldUnit: parseUnit(t(n.oldUnit)),
      oldCurrency: /^(eur|euro|€)$/i.test(t(n.currency).trim())
        ? 'EUR'
        : /^(ron|lei|leu)$/i.test(t(n.currency).trim())
          ? 'RON'
          : null,
      oldVatMode: /^(net|fara tva|fără tva)$/i.test(t(n.vat).trim())
        ? 'net'
        : /^(gross|cu tva)$/i.test(t(n.vat).trim())
          ? 'gross'
          : null,
      oldVatRate: null,
    };
  });
}
export function randomId() {
  if (typeof crypto.randomUUID == 'function') return crypto.randomUUID();
  let e = crypto.getRandomValues(new Uint8Array(16));
  ((e[6] = (e[6] & 15) | 64), (e[8] = (e[8] & 63) | 128));
  let t = Array.from(e, (e) => e.toString(16).padStart(2, '0')).join('');
  return `${t.slice(0, 8)}-${t.slice(8, 12)}-${t.slice(12, 16)}-${t.slice(16, 20)}-${t.slice(20)}`;
}
export var unitSelectOptions = SALE_UNITS.map((e) => ({
    value: e,
    label: e,
  })),
  emptyRequestRow = (e = '') => ({
    key: randomId(),
    description: e,
    id: '',
    quantity: null,
    unit: '',
    packaging: '',
    oldPrice: null,
    oldCurrency: '',
    oldUnit: '',
    oldVatMode: '',
    oldVatRate: null,
    sourceUnitsPerOfferUnit: null,
    confirmed: false,
  });
export function SalesWizard({ data: e, historicalEdition: t, onStage: n }) {
  let [r, i] = React.useState(false),
    [a, o] = React.useState('text'),
    [s, c] = React.useState(''),
    [l, u] = React.useState([]),
    [d, f] = React.useState([]),
    [p, m] = React.useState(1),
    [h, g] = React.useState(false),
    [v, y] = React.useState(''),
    [b, x] = React.useState(false),
    [S, C] = React.useState(false),
    [w, T] = React.useState(null),
    [E, D] = React.useState(false),
    [O, ee] = React.useState({
      county: '',
      segment: '',
      delivery: '',
      locality: '',
    }),
    [te, k] = React.useState(null),
    [A, j] = React.useState('0'),
    [M, N] = React.useState(0),
    [P, F] = React.useState(''),
    [ne, re] = React.useState({
      description: 0,
      quantity: -1,
      unit: -1,
      oldPrice: -1,
      oldUnit: -1,
      currency: -1,
      vat: -1,
    }),
    ie = e.products
      .filter((e) => e.price?.ok && (r || isUsualProduct(e)))
      .map((e) => ({
        ...e,
        name:
          productBaseName(e) +
          (hasWeightVariants(e) ? ' · ' + e.neck + ' · ' + formatNumber(e.grams || 0, 2) + ' g' : ''),
      })),
    ae = e.edition?.status === 'published';
  React.useEffect(() => {
    apiRequest('sales/settings')
      .then((e) => {
        (x(e.configured), C(e.configured));
      })
      .catch(() => {});
  }, []);
  let I = () => {
    (T(null), y(''));
  };
  function L(e, t) {
    (I(),
      u((n) =>
        n.map((n) =>
          n.key === e
            ? {
                ...n,
                ...t,
                confirmed: 'confirmed' in t ? t.confirmed : false,
              }
            : n,
        ),
      ));
  }
  function oe(e, t) {
    (I(),
      D(false),
      ee((n) => ({
        ...n,
        [e]: t,
        ...(e === 'county'
          ? {
              locality: '',
            }
          : {}),
      })));
  }
  async function se(e) {
    (g(true), y(''));
    try {
      await e();
    } catch (e) {
      y(e.message);
    } finally {
      g(false);
    }
  }
  function ce(e) {
    (u(
      e.map((e) => {
        let t = matchProducts(e.description, ie);
        return {
          ...emptyRequestRow(e.description),
          ...Object.fromEntries(Object.entries(e).filter(([, e]) => e != null)),
          id: t.length === 1 ? t[0].id : '',
          confirmed: false,
        };
      }),
    ),
      I(),
      m(2));
  }
  async function le() {
    await se(async () => {
      let t = await apiRequest('sales/interpret', {
        editionId: e.edition.id,
        text: s,
        useAI: S,
      });
      (ce(t.rows),
        f(t.questions),
        ee((e) => ({
          ...e,
          ...Object.fromEntries(
            ['county', 'segment', 'delivery', 'locality'].filter((e) => t[e]).map((e) => [e, t[e]]),
          ),
        })),
        D(false));
    });
  }
  async function ue(e) {
    await se(async () => {
      let t = await readImportFile(e);
      (k(t),
        F(e.name),
        j('0'),
        N(0),
        re({
          description: 0,
          quantity: -1,
          unit: -1,
          oldPrice: -1,
          oldUnit: -1,
          currency: -1,
          vat: -1,
        }),
        t.text && c(t.text));
    });
  }
  let de =
    l.length > 0 &&
    l.every((e) => e.id && e.quantity && e.unit && e.confirmed) &&
    E &&
    O.county &&
    O.segment &&
    O.delivery;
  async function fe() {
    await se(async () => {
      (T(
        await apiRequest('sales/review', {
          editionId: e.edition.id,
          historicalEdition: t,
          context: O,
          rows: l.map((e) => ({
            ...e,
            sourceName: e.description,
            packaging: e.packaging || void 0,
            oldCurrency: e.oldCurrency || null,
            oldUnit: e.oldUnit || null,
            oldVatMode: e.oldVatMode || null,
          })),
        }),
      ),
        m(3));
    });
  }
  let pe = w?.rows.length === l.length && w.rows.every((e) => e.ok);
  function me() {
    let t = (e) =>
        '"' +
        String(e ?? '')
          .replace(/^[\s]*[=+@-]/, "'$&")
          .replaceAll('"', '""') +
        '"',
      n = [
        ['Ediție', e.edition.name],
        ['Curs EUR/RON', e.fx],
        [
          'Produs sursă',
          'Produs ELECTRIC',
          'Cantitate',
          'UM ofertă',
          'Preț vechi net lei/UM',
          'Preț ELECTRIC net lei/UM',
          'Diferență lei/UM',
          'Observații',
        ],
        ...w.rows.map((e) => {
          let t = l.find((t) => t.key === e.key);
          return [
            t.description,
            e.product?.name,
            t.quantity,
            t.unit,
            e.comparison?.oldNet,
            e.product?.price.net,
            e.comparison?.difference,
            e.error || e.comparison?.issue || '',
          ];
        }),
      ]
        .map((e) => e.map(t).join(';'))
        .join('\r\n'),
      r = URL.createObjectURL(
        new Blob(['﻿' + n], {
          type: 'text/csv;charset=utf-8',
        }),
      ),
      i = document.createElement('a');
    ((i.href = r), (i.download = 'ELECTRIC-comparatie-preturi.csv'), i.click(), URL.revokeObjectURL(r));
  }
  return ae ? (
    <div className="sales-wizard">
      <div className="pet-offering-mode">
        <CheckboxField
          checked={r}
          onChange={(e) => {
            (i(e), u([]), m(1), I());
          }}
        >
          Proiecte speciale · include gramajele suplimentare
        </CheckboxField>
        <small>
          Implicit, asistentul propune gramajele uzuale. Schimbarea modului începe o selecție nouă.
        </small>
      </div>
      <div className="wizard-progress">
        {['Descrie sau importă', 'Verifică cererea', 'Prețuri și comparație'].map((e, t) => (
          <button
            key={e}
            disabled={t === 2 && !w}
            className={p === t + 1 ? 'active' : ''}
            onClick={() => m(t + 1)}
          >
            <span>{t + 1}</span>
            {e}
          </button>
        ))}
      </div>
      {v && (
        <div className="error-banner" role="alert">
          {v}
        </div>
      )}
      {p === 1 && (
        <section className="panel panel-pad">
          <div className="panel-title">
            <div>
              <h2>Cu ce ofertă te ajut?</h2>
              <p>Scrie cererea clientului, încarcă lista lui sau adaugă manual produsele.</p>
            </div>
            <SparklesIcon />
          </div>
          <div className="wizard-mode">
            <Button variant={a === 'text' ? 'default' : 'outline'} onClick={() => o('text')}>
              Scrie cererea
            </Button>
            <Button variant={a === 'file' ? 'default' : 'outline'} onClick={() => o('file')}>
              <UploadIcon size={16} />
              Excel / PDF
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                (ce([
                  {
                    description: '',
                  },
                ]),
                  f([]));
              }}
            >
              <PlusIcon size={16} />
              Selecție manuală
            </Button>
          </div>
          {a === 'file' && (
            <div className="import-zone">
              <Field label="Lista clientului sau oferta furnizorului actual">
                <FilePicker accept=".xlsx,.xls,.csv,.pdf" disabled={h} onFile={ue} />
              </Field>
              <small>
                Maximum 15 MB · fișierul este citit local. AI primește textul numai la apăsarea „Interpretează
                cu AI”.
              </small>
              {P && <b>{P}</b>}
              {te && <p>{te.warning}</p>}
            </div>
          )}
          {a === 'file' && te?.sheets.length ? (
            <>
              <div className="form-grid">
                <Field label="Foaia Excel">
                  <SelectField
                    label="Foaia Excel"
                    value={A}
                    onChange={(e) => {
                      (j(e), N(0));
                    }}
                    options={te.sheets.map((e, t) => ({
                      value: String(t),
                      label: e.name,
                    }))}
                  />
                </Field>
                <Field label="Rândul cu titlurile coloanelor">
                  <Input
                    type="number"
                    min={1}
                    max={te.sheets[Number(A)].rows.length}
                    value={M + 1}
                    onChange={(e) => N(Math.max(0, Number(e.target.value) - 1))}
                  />
                </Field>
              </div>
              <div className="import-columns">
                {Object.entries({
                  description: 'Produs / denumire',
                  quantity: 'Cantitate cerută',
                  unit: 'UM cantitate',
                  oldPrice: 'Preț vechi unitar',
                  oldUnit: 'UM preț vechi',
                  currency: 'Moneda prețului',
                  vat: 'Cu / fără TVA',
                }).map(([e, t]) => (
                  <Field key={e} label={t}>
                    <SelectField
                      label={t}
                      value={String(ne[e])}
                      onChange={(t) =>
                        re((n) => ({
                          ...n,
                          [e]: Number(t),
                        }))
                      }
                      options={[
                        {
                          value: '-1',
                          label: 'Necompletat',
                        },
                        ...(te.sheets[Number(A)].rows[M] || []).map((e, t) => ({
                          value: String(t),
                          label: `${t + 1}. ${e || 'Coloană fără titlu'}`,
                        })),
                      ]}
                    />
                  </Field>
                ))}
              </div>
              <div className="import-preview">
                <Table>
                  <TableBody>
                    {te.sheets[Number(A)].rows.slice(M, M + 5).map((e, t) => (
                      <TableRow key={t}>
                        {e.map((e, t) => (
                          <TableCell key={t}>{e}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Button
                disabled={h}
                onClick={() =>
                  void se(async () => {
                    (ce(mapSheetRows(te.sheets[Number(A)].rows, M, ne)),
                      f([
                        'Confirmă moneda și baza TVA pentru fiecare preț vechi. Nu folosi totalul poziției în coloana de preț unitar.',
                      ]));
                  })
                }
              >
                Preia coloanele și verifică
                <ArrowRightIcon size={16} />
              </Button>
            </>
          ) : (
            <>
              <Field
                label={
                  a === 'file'
                    ? 'Text extras din PDF · poți corecta înainte de interpretare'
                    : 'Cererea clientului'
                }
              >
                <Textarea
                  className="request-text"
                  data-kind="raw"
                  value={s}
                  maxLength={6e4}
                  onChange={(e) => c(e.target.value)}
                  placeholder={
                    'Ex.: Vreau 2.000 bucăți de borcane PET de 1 L pentru un producător mic din Vrancea, livrare cu camion.\nPentru mai multe produse poți scrie câte unul pe rând.'
                  }
                />
              </Field>
              <div className="wizard-actions">
                <CheckboxField disabled={!b} checked={S} onChange={C}>
                  {'Interpretare cu AI '}
                  {b ? 'conectat' : '· necesită conectarea OpenAI de către administrator'}
                </CheckboxField>
                <Button disabled={h || s.trim().length < 3} onClick={le}>
                  {h ? <LoaderCircleIcon className="spin" /> : <SparklesIcon size={17} />}{' '}
                  {S ? 'Interpretează cu AI' : 'Interpretează local'}
                </Button>
              </div>
              <p className="help-text">
                Nicio ofertă nu este emisă automat. Vei verifica datele și prețurile înainte de generare.
              </p>
            </>
          )}
        </section>
      )}
      {p === 2 && (
        <>
          <section className="panel panel-pad">
            <h2>Condițiile cererii</h2>
            {d.length > 0 && (
              <div className="wizard-questions">
                {d.map((e, t) => (
                  <p key={t}>{e}</p>
                ))}
              </div>
            )}
            <div className="wizard-context">
              <Field label="Județ">
                <SelectField
                  label="Județ"
                  value={O.county || 'none'}
                  onChange={(e) => oe('county', e === 'none' ? '' : e)}
                  options={[
                    {
                      value: 'none',
                      label: 'În ce județ?',
                    },
                    ...e.counties.map((e) => ({
                      value: e.id,
                      label: e.name,
                    })),
                  ]}
                />
              </Field>
              <Field label="Tip de client">
                <SelectField
                  label="Tip de client"
                  value={O.segment || 'none'}
                  onChange={(e) => oe('segment', e === 'none' ? '' : e)}
                  options={[
                    {
                      value: 'none',
                      label: 'Cum încadrăm clientul?',
                    },
                    ...Object.entries(segmentNames).map(([e, t]) => ({
                      value: e,
                      label: t,
                    })),
                  ]}
                />
              </Field>
              <Field label="Transport negociat">
                <SelectField
                  label="Transport negociat"
                  value={O.delivery || 'none'}
                  onChange={(e) => oe('delivery', e === 'none' ? '' : e)}
                  options={[
                    {
                      value: 'none',
                      label: 'Alege transportul',
                    },
                    {
                      value: 'exw',
                      label: 'Ridicare de la fabrică',
                    },
                    {
                      value: 'truck',
                      label: 'Camion · inclus',
                    },
                    {
                      value: 'tir',
                      label: 'TIR · inclus',
                    },
                    {
                      value: 'pallex',
                      label: 'Pallex · inclus',
                    },
                  ]}
                />
              </Field>
              <Field label="Localitate pentru calcul transport">
                <SelectField
                  label="Localitate pentru calcul transport"
                  value={O.locality || 'county'}
                  onChange={(e) => oe('locality', e === 'county' ? '' : e)}
                  options={[
                    {
                      value: 'county',
                      label: 'Distanța stabilită pentru județ',
                    },
                    ...e.localities
                      .filter((e) => e.countyId === O.county)
                      .map((e) => ({
                        value: e.id,
                        label: e.name,
                      })),
                  ]}
                />
              </Field>
            </div>
            <CheckboxField
              checked={E}
              onChange={(e) => {
                (I(), D(e));
              }}
            >
              Confirm încadrarea clientului și condițiile de livrare
            </CheckboxField>
            <p className="help-text">
              Adresa exactă se completează în oferta finală. Dacă localitatea nu este configurată,
              administratorul poate adăuga distanța în Cheltuieli → Transport · costuri.
            </p>
          </section>
          <div className="panel-title">
            <h2>
              {l.length}
              {' poziții de verificat'}
            </h2>
            <Button
              variant="outline"
              disabled={l.length >= 100}
              onClick={() => {
                (I(), u((e) => [...e, emptyRequestRow()]));
              }}
            >
              <PlusIcon size={16} />
              Poziție
            </Button>
          </div>
          {l.map((t, n) => {
            let r = ie.find((e) => e.id === t.id),
              i = matchProducts(t.description, ie),
              o = [...i, ...ie.filter((e) => !i.some((t) => t.id === e.id))];
            return (
              <section key={t.key} className="panel wizard-row">
                <div className="wizard-row-head">
                  <b>
                    {n + 1}
                    {'. '}
                    {t.description || 'Produs nou în cerere'}
                  </b>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={'Elimină poziția ' + (n + 1)}
                    onClick={() => {
                      (I(), u((e) => e.filter((e) => e.key !== t.key)));
                    }}
                  >
                    <Trash2Icon size={16} />
                  </Button>
                </div>
                <div className="wizard-row-fields">
                  <Field label="Denumirea din cerere / sursă">
                    <Input
                      value={t.description}
                      maxLength={1e3}
                      onChange={(e) =>
                        L(t.key, {
                          description: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Produs ELECTRIC · verifică specificațiile">
                    <SelectField
                      label="Produs ELECTRIC · verifică specificațiile"
                      value={t.id || 'none'}
                      onChange={(e) => {
                        let n = ie.find((t) => t.id === e);
                        L(t.key, {
                          id: e === 'none' ? '' : e,
                          unit: n && ['pet', 'jars'].includes(n.family) ? 'buc' : t.unit,
                          packaging: n?.packaging || '',
                        });
                      }}
                      options={[
                        {
                          value: 'none',
                          label:
                            i.length > 1 ? 'Mai multe potriviri · alege produsul' : 'Alege produsul exact',
                        },
                        ...o.map((e) => ({
                          value: e.id,
                          label: (i.some((t) => t.id === e.id) ? 'Sugestie · ' : '') + e.name,
                        })),
                      ]}
                    />
                  </Field>
                  <Field label="Cantitate cerută">
                    <UnitNumberInput
                      unit={t.unit || 'UM'}
                      value={t.quantity}
                      onChange={(e) =>
                        L(t.key, {
                          quantity: e,
                        })
                      }
                    />
                  </Field>
                  <Field label="Unitate solicitată">
                    <SelectField
                      label="Unitate solicitată"
                      value={t.unit || 'none'}
                      onChange={(e) =>
                        L(t.key, {
                          unit: e === 'none' ? '' : e,
                          sourceUnitsPerOfferUnit: null,
                        })
                      }
                      options={
                        r && ['pet', 'jars'].includes(r.family)
                          ? [
                              {
                                value: 'buc',
                                label: 'buc',
                              },
                            ]
                          : [
                              {
                                value: 'none',
                                label: 'Alege UM',
                              },
                              ...unitSelectOptions,
                            ]
                      }
                    />
                  </Field>
                  {r?.packagingOptions?.length > 0 && (
                    <Field label="Ambalare negociată">
                      <SelectField
                        label="Ambalare negociată"
                        value={t.packaging || r.packaging || 'bag'}
                        onChange={(e) =>
                          L(t.key, {
                            packaging: e,
                          })
                        }
                        options={r.packagingOptions}
                      />
                    </Field>
                  )}
                </div>
                {r && (
                  <p className="help-text">
                    {r.name}
                    {' · '}
                    {r.volumeMl ? `${formatVolume(r.volumeMl)} · ` : ''}
                    {r.grams ? `${r.grams} g · ` : ''}
                    {r.neck || ''}
                    {' · Unitate de bază: '}
                    {r.baseUnit || r.unit}
                    {'. Unități validate: '}
                    {(r.unitOptions || [r.unit]).join(', ')}.
                    {r.family === 'jars' ? ' Capacul este inclus.' : ''}
                  </p>
                )}
                <details className="old-price" open={a === 'file' || t.oldPrice != null}>
                  <summary>Prețul furnizorului actual · comparație opțională</summary>
                  <div className="import-columns">
                    <Field label="Preț vechi">
                      <UnitNumberInput
                        unit={
                          (t.oldCurrency === 'EUR' ? '€' : t.oldCurrency === 'RON' ? 'lei' : 'monedă') +
                          ' / ' +
                          (t.oldUnit || 'UM')
                        }
                        value={t.oldPrice}
                        onChange={(e) =>
                          L(t.key, {
                            oldPrice: e,
                          })
                        }
                      />
                    </Field>
                    <Field label="Monedă veche">
                      <SelectField
                        label="Monedă veche"
                        value={t.oldCurrency || 'none'}
                        onChange={(e) =>
                          L(t.key, {
                            oldCurrency: e === 'none' ? '' : e,
                          })
                        }
                        options={[
                          {
                            value: 'none',
                            label: 'De clarificat',
                          },
                          {
                            value: 'RON',
                            label: 'Lei',
                          },
                          {
                            value: 'EUR',
                            label: 'Euro',
                          },
                        ]}
                      />
                    </Field>
                    <Field label="UM preț vechi">
                      <SelectField
                        label="UM preț vechi"
                        value={t.oldUnit || 'none'}
                        onChange={(e) =>
                          L(t.key, {
                            oldUnit: e === 'none' ? '' : e,
                            sourceUnitsPerOfferUnit: null,
                          })
                        }
                        options={[
                          {
                            value: 'none',
                            label: 'De clarificat',
                          },
                          ...unitSelectOptions,
                        ]}
                      />
                    </Field>
                    <Field label="TVA în prețul vechi">
                      <SelectField
                        label="TVA în prețul vechi"
                        value={t.oldVatMode || 'none'}
                        onChange={(e) =>
                          L(t.key, {
                            oldVatMode: e === 'none' ? '' : e,
                          })
                        }
                        options={[
                          {
                            value: 'none',
                            label: 'De clarificat',
                          },
                          {
                            value: 'net',
                            label: 'Fără TVA',
                          },
                          {
                            value: 'gross',
                            label: 'Cu TVA',
                          },
                        ]}
                      />
                    </Field>
                    {t.oldVatMode === 'gross' && (
                      <Field label="Cota TVA veche">
                        <UnitNumberInput
                          unit="%"
                          percent={true}
                          value={t.oldVatRate}
                          onChange={(e) =>
                            L(t.key, {
                              oldVatRate: e,
                            })
                          }
                        />
                      </Field>
                    )}
                    {t.oldUnit && t.unit && t.oldUnit !== t.unit && (
                      <Field
                        label="Conversie din oferta sursă"
                        hint="Factor verificat din specificația furnizorului actual, nu din produsul nostru."
                      >
                        <UnitNumberInput
                          unit={t.oldUnit + ' / ' + t.unit}
                          value={t.sourceUnitsPerOfferUnit}
                          onChange={(e) =>
                            L(t.key, {
                              sourceUnitsPerOfferUnit: e,
                            })
                          }
                        />
                      </Field>
                    )}
                  </div>
                  {t.oldCurrency === 'EUR' && (
                    <p className="help-text">
                      {'Comparația folosește cursul ediției selectate: '}
                      {formatNumber(e.fx, 4)}
                      {' lei / EUR.'}
                    </p>
                  )}
                </details>
                <CheckboxField
                  checked={t.confirmed}
                  onChange={(e) =>
                    L(t.key, {
                      confirmed: e,
                    })
                  }
                >
                  Am verificat echivalența produsului, cantitatea, unitatea și datele sursei
                </CheckboxField>
              </section>
            );
          })}
          <div className="wizard-actions">
            <p>
              {l.filter((e) => e.confirmed).length}
              {' / '}
              {l.length}
              {' poziții confirmate'}
            </p>
            <Button disabled={h || !de} onClick={fe}>
              {h ? <LoaderCircleIcon className="spin" /> : <CircleCheckIcon size={17} />}Calculează după
              politica selectată
            </Button>
          </div>
        </>
      )}
      {p === 3 && w && (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Prețurile ELECTRIC și comparația</h2>
              <p>
                {w.editionName}
                {' · toate valorile comparate în lei / UM, fără TVA'}
              </p>
            </div>
            <Button variant="outline" onClick={me}>
              <DownloadIcon size={16} />
              Excel / CSV
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produs / cantitate</TableHead>
                <TableHead>Preț vechi</TableHead>
                <TableHead>Preț ELECTRIC</TableHead>
                <TableHead>Diferență</TableHead>
                <TableHead>Verificare</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {w.rows.map((e) => {
                let t = l.find((t) => t.key === e.key);
                return (
                  <TableRow key={e.key}>
                    <TableCell>
                      <b>{e.product?.name || t.description}</b>
                      <small className="cell-small">
                        {t.quantity} {t.unit}
                        {e.product?.packagingLabel ? ' · ' + e.product.packagingLabel : ''}
                      </small>
                      {e.product?.baseUnit !== t.unit && e.ok && (
                        <small className="cell-small">
                          {'Echivalent: '}
                          {formatNumber(e.baseQuantity, 3)} {e.product.baseUnit}
                        </small>
                      )}
                    </TableCell>
                    <TableCell>
                      {e.comparison?.oldNet == null ? 'De clarificat' : formatLei(e.comparison.oldNet)}
                    </TableCell>
                    <TableCell>
                      {e.ok ? formatLei(e.product.price.net, e.product.priceDecimals ?? 4) : 'Indisponibil'}
                    </TableCell>
                    <TableCell>
                      {e.comparison?.difference == null ? (
                        '—'
                      ) : (
                        <>
                          {formatLei(e.comparison.difference)}
                          <small className="cell-small">
                            {e.comparison.percent == null
                              ? ''
                              : formatNumber(e.comparison.percent * 100) + '%'}
                          </small>
                        </>
                      )}
                    </TableCell>
                    <TableCell>{e.error || e.comparison?.issue || 'Calcul verificat'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="panel-pad">
            <p className="help-text">
              Un preț vechi incomplet rămâne necomparabil. Oferta ELECTRIC folosește exclusiv prețurile
              calculate mai sus și va afișa TVA conform tipului de client.
            </p>
            <div className="wizard-actions">
              <Button variant="outline" onClick={() => m(2)}>
                Înapoi la verificare
              </Button>
              <Button
                disabled={!pe || h}
                onClick={() =>
                  n(
                    O,
                    l.map((e) => ({
                      ...e,
                      packaging: e.packaging || void 0,
                    })),
                  )
                }
              >
                Continuă cu oferta ELECTRIC
                <ArrowRightIcon size={17} />
              </Button>
            </div>
          </div>
        </section>
      )}
    </div>
  ) : (
    <section className="panel panel-pad">
      <h2>Asistentul folosește politica publicată</h2>
      <p>
        Activează o ediție sau selectează o ediție publicată din lista de mai sus. Costurile în lucru nu devin
        prețuri pentru clienți.
      </p>
    </section>
  );
}
export var DEFAULT_FLEX_CATEGORIES = [
  ['films', 'Folii'],
  ['sacks', 'Saci'],
  ['bags', 'Pungi'],
  ['garbage', 'Saci menajeri'],
  ['courier', 'Plicuri pentru curier'],
  ['vest', 'Sacoșe maiou'],
  ['banana', 'Sacoșe banană'],
  ['food-sets', 'Pungi alimentare la set'],
  ['bags-kg', 'Pungi la kilogram'],
].map(([e, t]) => ({
  id: e,
  name: t,
}));
export function getFlexCategories(e) {
  return e.flexCategories ?? DEFAULT_FLEX_CATEGORIES;
}

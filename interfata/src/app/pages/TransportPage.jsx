import * as React from 'react';
import { PackageIcon, RotateCcwIcon, TruckIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { familyNames, formatNumber } from '../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { formatVolume, getPalletUnits, getPallexPacks, getTirUnits, getTruckUnits } from '../engine/formula';
import { catalogPackagedFamilies, packagingModeOptions } from '../engine/packaging-catalog';
import { Field, SelectField, UnitNumberInput, VolumeInput } from '../components/ui/form-controls';
import { Tabs, TabsList, TabsTrigger } from './preforms/preform-editors';
import { CalcValue } from '../components/CalcValue';
import { LINK, nf } from '../lib/calc-explain';

/**
 * Transportul flacoanelor și borcanelor. 2.16.1: două pagini separate (submeniuri în Cheltuieli):
 * part="loads" — cantitățile (bucăți pe cursă la camion și TIR, tăvițe și bucăți pe palet Pallex);
 * part="rates" — costurile (lei/km camion și TIR, drumul facturat, prețul Pallex pe palet, distanțele pe județe).
 */
export function TransportPage({ state: e, edit: t, locked: n, part = 'loads' }) {
  let [r, i] = React.useState('pet'),
    [a, o] = React.useState('tray'),
    s = e.transportPolicy;
  if (!s)
    return (
      <section className="panel panel-pad">
        <h2>Transport</h2>
        <p>
          Tarifele acestei ediții sunt păstrate. Creează o revizie pentru configurarea separată Camion, TIR și
          Palex.
        </p>
      </section>
    );
  let c = (e.packagingCatalog?.rows ?? [])
      .filter((e) => e.family === r)
      .sort((e, t) => e.volumeMl - t.volumeMl),
    l = (t) => ({
      ...e.products.find((e) => e.family === t.family && e.volumeMl === t.volumeMl),
      family: t.family,
      volumeMl: t.volumeMl,
      unit: 'buc',
    }),
    u = (e, n, r) =>
      t((t) => {
        let i = t.packagingCatalog.rows.find((t) => t.family === e.family && t.volumeMl === e.volumeMl);
        n === 'pallexBagUnits' ? (i.pallexBagUnits = r) : ((i[n] ??= {}), (i[n][a] = r));
        for (let e of t.products) e.family === i.family && e.volumeMl === i.volumeMl && (e.reviewed = false);
      }),
    d = (e, n) =>
      t((t) => {
        n != null && (t.config[e] = n);
      });
  if (part === 'rates')
    return (
      <div className="freight-workspace" data-freight-part="rates">
        <section className="panel freight-rates">
          <div className="panel-title">
            <h2>Tarife de transport</h2>
          </div>
          <div className="expense-grid freight-rate-grid">
            <Field label="Camion · tarif">
              <UnitNumberInput
                label="Tarif camion"
                unit="lei / km"
                disabled={n}
                value={e.config.truckKm}
                onChange={(e) => d('truckKm', e)}
              />
            </Field>
            <Field label="Camion · drum facturat">
              <SelectField
                label="Drum camion"
                disabled={n}
                value={String(e.config.truckReturn)}
                onChange={(e) => d('truckReturn', Number(e))}
                options={[
                  { value: '1', label: 'Dus' },
                  { value: '2', label: 'Dus–întors' },
                  ...([1, 2].includes(e.config.truckReturn)
                    ? []
                    : [{ value: String(e.config.truckReturn), label: 'Setare existentă' }]),
                ]}
              />
            </Field>
            <Field label="TIR · tarif">
              <UnitNumberInput
                label="Tarif TIR"
                unit="lei / km"
                disabled={n}
                value={e.config.tirKm}
                onChange={(e) => d('tirKm', e)}
              />
            </Field>
            <Field label="Pallex · preț pe palet">
              <UnitNumberInput
                label="Tarif Palex pe palet"
                unit="lei / palet"
                disabled={n}
                value={s.pallexPrice}
                onChange={(e) =>
                  t((t) => {
                    e != null && (t.transportPolicy.pallexPrice = e);
                  })
                }
              />
            </Field>
          </div>
          <p className="compact-help">
            Camion și TIR: costul cursei = distanța până la client × tariful (× 2 la dus–întors), împărțit la
            bucățile din cursă (Transport · cantități). Pallex: preț fix pe palet, independent de kilometri;
            oferta include și paletul incomplet.
          </p>
        </section>
        <section className="panel">
          <div className="panel-title">
            <h2>Distanțe pe județe · camion și TIR</h2>
          </div>
          <div className="distance-grid panel-pad">
            {e.counties.map((e) => (
              <Field key={e.id} label={e.name}>
                <UnitNumberInput
                  label={'Distanță ' + e.name}
                  unit="km"
                  disabled={n}
                  value={e.distance}
                  onChange={(n) =>
                    t((t) => {
                      n != null && (t.counties.find((t) => t.id === e.id).distance = n);
                    })
                  }
                />
              </Field>
            ))}
          </div>
        </section>
      </div>
    );
  return (
    <div className="freight-workspace" data-freight-part="loads">
      <section className="panel freight-selectors">
        <div>
          <b>Capacități de transport</b>
          <SelectField
            label="Familia transportului"
            value={r}
            onChange={(e) => i(e)}
            options={catalogPackagedFamilies.map((e) => ({
              value: e,
              label: familyNames[e],
            }))}
          />
        </div>
        <Tabs value={a} onValueChange={(e) => o(e)}>
          <TabsList>
            {packagingModeOptions.map((e) => (
              <TabsTrigger key={e.value} value={e.value}>
                {e.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </section>
      {/* 2.16.1: camion și TIR într-un singur tabel (aceleași volume pe rând), câmpuri compacte. */}
      <section className="panel vehicle-panel vehicle-loads">
        <div className="panel-title vehicle-loads-head">
          <h2>
            <TruckIcon size={18} />
            Camion și TIR · bucăți pe cursă
          </h2>
          <Field label="TIR față de camion">
            <UnitNumberInput
              label="Capacitate TIR față de camion"
              unit="×"
              disabled={n}
              value={e.config.tirCapacityFactor}
              onChange={(e) => d('tirCapacityFactor', e)}
            />
          </Field>
        </div>
        <Table className="vehicle-loads-table">
          <TableHeader>
            <TableRow>
              <TableHead>Volum</TableHead>
              <TableHead>Camion</TableHead>
              <TableHead>
                TIR<small> · gol = camion × {formatNumber(e.config.tirCapacityFactor, 1)}</small>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {c.map((r) => (
              <TableRow key={r.volumeMl}>
                <TableCell>
                  <b>{formatVolume(r.volumeMl)}</b>
                </TableCell>
                {['truck', 'tir'].map((t) => (
                  <TableCell key={t}>
                    <div className="capacity-edit">
                      <UnitNumberInput
                        label={(t === 'truck' ? 'Camion' : 'TIR') + ' · ' + formatVolume(r.volumeMl)}
                        unit="buc / cursă"
                        disabled={n}
                        value={t === 'truck' ? getTruckUnits(e, l(r), a) : getTirUnits(e, l(r), a)}
                        onChange={(e) => u(r, t === 'truck' ? 'truckUnits' : 'tirUnits', e)}
                      />
                      {t === 'tir' && r.tirUnits?.[a] != null && (
                        <Button
                          disabled={n}
                          variant="ghost"
                          size="icon"
                          aria-label={'Preia capacitatea TIR din camion · ' + formatVolume(r.volumeMl)}
                          onClick={() => u(r, 'tirUnits', null)}
                        >
                          <RotateCcwIcon size={13} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
      <section className="panel palex-panel">
        <div className="panel-title">
          <div>
            <h2>
              <PackageIcon size={18} />
              Pallex · bucăți pe palet
            </h2>
            <p>
              {'Prețul pe palet ('}
              {formatNumber(s.pallexPrice ?? 0, 0)}
              {' lei) se completează în Transport · costuri. Aici: câte tăvițe și bucăți intră pe un palet.'}
            </p>
          </div>
        </div>
        <details className="palex-bands">
          <summary>Tăvițe standard pe palet · intervale de volum</summary>
          <div className="palex-band-grid">
            {s.pallexBands.map((e, r) => (
              <div key={r}>
                <Field
                  label={
                    e.maxVolumeMl == null
                      ? 'Peste ' + formatVolume(s.pallexBands[r - 1]?.maxVolumeMl)
                      : 'Până la'
                  }
                >
                  {e.maxVolumeMl == null ? (
                    <span className="last-band">Inclusiv 10 L și mai mult</span>
                  ) : (
                    <VolumeInput
                      label={'Limită interval Palex ' + (r + 1)}
                      disabled={n}
                      value={e.maxVolumeMl}
                      onChange={(e) =>
                        t((t) => {
                          e != null && (t.transportPolicy.pallexBands[r].maxVolumeMl = e);
                        })
                      }
                    />
                  )}
                </Field>
                <UnitNumberInput
                  label={'Tăvițe / palet · interval ' + (r + 1)}
                  unit="tăvițe / palet"
                  disabled={n}
                  value={e.trays}
                  onChange={(e) =>
                    t((t) => {
                      e != null && (t.transportPolicy.pallexBands[r].trays = e);
                    })
                  }
                />
              </div>
            ))}
          </div>
        </details>
        <div className="palex-summary">
          {s.pallexBands.map((e, t) => (
            <span key={t}>
              {e.maxVolumeMl == null
                ? 'Peste ' + formatVolume(s.pallexBands[t - 1]?.maxVolumeMl)
                : '≤ ' + formatVolume(e.maxVolumeMl)}
              {': '}
              <b>
                {e.trays * (a === 'mini' ? 3 : 1)}
                {' tăvițe'}
              </b>
            </span>
          ))}
        </div>
        <div className="vehicle-scroll palex-scroll">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Volum</TableHead>
                {a !== 'bag' && (
                  <>
                    <TableHead>Bucăți / tăviță</TableHead>
                    <TableHead>Tăvițe / palet</TableHead>
                  </>
                )}
                <TableHead>Bucăți / palet</TableHead>
                <TableHead>
                  Transport / bucată<small>palet complet</small>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {c.map((t) => {
                let r = getPalletUnits(e, l(t), a),
                  row = '[data-pallex-row="' + t.family + '-' + t.volumeMl + '"] ',
                  // 2.24.0: transportul pe bucată → prețul paletului și bucățile de pe palet
                  explain = () => ({
                    title: 'Pallex · transport / bucată · ' + formatVolume(t.volumeMl),
                    subtitle: familyNames[t.family] + ' · palet complet',
                    value: r && r > 0 ? nf(s.pallexPrice / r, 4) + ' lei / buc' : null,
                    formula:
                      'Transport / bucată = preț Pallex pe palet ÷ bucăți / palet' +
                      (a === 'bag' ? '' : ' (tăvițe / palet × bucăți / tăviță)'),
                    rows: [
                      {
                        label: 'Preț Pallex pe palet',
                        value: nf(s.pallexPrice, 0) + ' lei',
                        links: [LINK.pallex()],
                      },
                      a !== 'bag' && {
                        label: 'Bucăți / tăviță',
                        value: t[a] == null ? 'de completat' : nf(t[a], 0),
                        detail: 'din Ambalaje (bucăți pe tăviță, pe volum)',
                        links: [
                          {
                            label: 'Ambalaje · bucăți pe tăviță',
                            page: 'expenses',
                            target: { tab: 'packaging' },
                          },
                        ],
                      },
                      a !== 'bag' && {
                        label: 'Tăvițe / palet',
                        value: nf(getPallexPacks(e, t, a), 0),
                        detail: t.pallexPacks?.[a] != null ? 'valoare proprie' : 'din intervalul de volum',
                        links: [LINK.here('Tăvițe / palet (tabel)', row + 'td:nth-child(3)')],
                      },
                      {
                        label: 'Bucăți / palet',
                        value: r == null ? 'de completat' : nf(r, 0),
                        links: a === 'bag' ? [LINK.here('Bucăți / palet (tabel)', row)] : [],
                      },
                    ],
                    missing:
                      r && r > 0
                        ? []
                        : [
                            {
                              label: 'Bucățile pe palet nu se pot calcula încă.',
                              link: LINK.here('Rândul din tabel', row),
                            },
                          ],
                  });
                return (
                  <TableRow key={t.volumeMl} data-pallex-row={t.family + '-' + t.volumeMl}>
                    <TableCell>
                      <b>{formatVolume(t.volumeMl)}</b>
                    </TableCell>
                    {a !== 'bag' && (
                      <>
                        <TableCell>{t[a] == null ? '—' : formatNumber(t[a], 0) + ' buc'}</TableCell>
                        <TableCell>
                          <div className="capacity-edit">
                            <UnitNumberInput
                              label={'Palex tăvițe / palet · ' + formatVolume(t.volumeMl)}
                              unit="tăvițe"
                              disabled={n}
                              value={getPallexPacks(e, t, a)}
                              onChange={(e) => u(t, 'pallexPacks', e)}
                            />
                            {t.pallexPacks?.[a] != null && (
                              <Button
                                disabled={n}
                                variant="ghost"
                                size="icon"
                                aria-label={'Preia intervalul Palex · ' + formatVolume(t.volumeMl)}
                                onClick={() => u(t, 'pallexPacks', null)}
                              >
                                <RotateCcwIcon size={13} />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </>
                    )}
                    <TableCell>
                      {a === 'bag' ? (
                        <UnitNumberInput
                          label={'Palex bucăți / palet · ' + formatVolume(t.volumeMl)}
                          unit="buc / palet"
                          disabled={n}
                          value={r}
                          onChange={(e) => u(t, 'pallexBagUnits', e)}
                        />
                      ) : r == null ? (
                        '—'
                      ) : (
                        formatNumber(r, 0) + ' buc'
                      )}
                    </TableCell>
                    <TableCell>
                      <CalcValue id="pallex-unit" explain={explain}>
                        <b>{r && r > 0 ? formatNumber(s.pallexPrice / r, 4) + ' lei/buc' : '—'}</b>
                      </CalcValue>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <p className="compact-help">
          {a === 'bag'
            ? 'La sac / husă introduci direct bucățile încărcate pe palet.'
            : 'Tăvițele mini se preiau la 3 × numărul tăvițelor standard; poți corecta individual. Bucăți pe palet = tăvițe pe palet × bucăți pe tăviță. La ofertare, numărul de paleți se rotunjește în sus după cantitatea comandată; se repartizează și stretchul și costul paleților folosiți.'}
        </p>
      </section>
    </div>
  );
}

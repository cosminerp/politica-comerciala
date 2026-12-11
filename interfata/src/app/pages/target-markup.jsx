import * as React from 'react';
import { toast } from 'sonner';
import { CheckIcon, TriangleAlertIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { Field, NativeSelect, UnitNumberInput } from '../components/ui/form-controls';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { familyNames, formatLei, formatNumber, segmentNames } from '../lib/format';
import { markupForPrice, priceInUnit, productLabel, withPricingBatch } from '../engine/pricing';
import { matchTargets, presetsFor, targetCounty } from '../lib/price-targets';

// 2.26.0 · Politică comercială → Adaos pe produs: adaosul propriu al fiecărui produs calculat din prețul dorit (fără
// TVA), pentru o categorie de client, un județ și un tip de transport. Prețul din alte județe diferă doar prin
// transport (adaosul propriu al produsului are prioritate față de județ, familie și pragurile cantitative).

export var DELIVERY_OPTIONS = [
  { value: 'truck', label: 'Camion · inclus' },
  { value: 'tir', label: 'TIR · inclus' },
  { value: 'pallex', label: 'Pallex · inclus' },
  { value: 'exw', label: 'Ridicare din fabrică' },
];

var pct = (r) => formatNumber(r * 100, 2) + '%';

export function TargetMarkupPanel({ state, edit, locked, family }) {
  let presets = presetsFor(family),
    preset = presets[0] || null,
    [open, setOpen] = React.useState(false),
    [segment, setSegment] = React.useState(preset?.segment || 'distributor'),
    [county, setCounty] = React.useState(
      (preset && targetCounty(state, preset)) || state.counties[0]?.id || '',
    ),
    [delivery, setDelivery] = React.useState(preset?.delivery || 'truck'),
    [quantity, setQuantity] = React.useState(1000),
    [targets, setTargets] = React.useState({}),
    [missing, setMissing] = React.useState(null),
    products = React.useMemo(
      () => state.products.filter((p) => p.family === family && p.active && !p.colorOf),
      [state.products, family],
    );
  // La schimbarea familiei: alt preset, alte ținte.
  React.useEffect(() => {
    (setTargets({}), setMissing(null), setOpen(false));
    let p = presetsFor(family)[0];
    p && (setSegment(p.segment), setDelivery(p.delivery), setCounty(targetCounty(state, p) || county));
  }, [family]);
  let ctx = { county, segment, delivery, quantity: quantity || 1000 },
    rows = React.useMemo(
      () =>
        withPricingBatch(state, () =>
          products.map((p) => {
            let target = targets[p.id],
              r = target ? markupForPrice(state, p, ctx, target) : null,
              before = r?.before ?? priceInUnit(state, p, ctx, p.unit);
            return { p, target, r, before };
          }),
        ),
      [state, products, targets, county, segment, delivery, quantity],
    ),
    ready = rows.filter((x) => x.r?.ok),
    // 2.27.0: mai multe oferte pe familie — prețurile se adună (ex. flacoanele și canistrele HDPE).
    loadPreset = (pr = preset) => {
      let m = matchTargets(state.products, pr),
        c = targetCounty(state, pr);
      (setSegment(pr.segment), setDelivery(pr.delivery), c && setCounty(c));
      (setTargets((t) => ({ ...t, ...m.targets })),
        setMissing((x) => [...(x || []).filter((r) => r.preset !== pr.id), ...m.missing.map((r) => ({ ...r, preset: pr.id }))]),
        setOpen(true));
    },
    apply = () => {
      edit((s) => {
        for (let x of ready) {
          let p = s.products.find((y) => y.id === x.p.id);
          p && ((p.markup ??= {}), (p.markup[x.r.segment] = x.r.rate), (p.markupOverridesQuantity = true));
        }
      });
      toast.success(
        'Adaosurile proprii (' +
          segmentNames[segment] +
          ') au fost puse la ' +
          ready.length +
          ' produse. Verifică și apasă „Salvează modificările”.',
      );
      setTargets({});
    },
    countyName = state.counties.find((c) => c.id === county)?.name || '';
  return (
    <section className="panel target-markup" data-target-markup>
      <div className="panel-title">
        <div>
          <h2>Adaos din prețul dorit</h2>
          <p className="muted">
            Scrii prețul final (fără TVA) pe care îl vrei pentru o categorie, un județ și un transport;
            adaosul propriu al fiecărui produs se calculează din costurile de acum.
          </p>
        </div>
        <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Ascunde' : 'Calculează adaosurile'}
        </Button>
      </div>
      {!open &&
        presets.map((pr) => (
          <div key={pr.id} className="panel-pad target-preset">
            <span>
              Prețurile din <b>{pr.label}</b> ({segmentNames[pr.segment]}, {pr.county},{' '}
              {DELIVERY_OPTIONS.find((d) => d.value === pr.delivery)?.label.toLowerCase()}) sunt pregătite.
            </span>
            <Button size="sm" onClick={() => loadPreset(pr)} data-target-preset={pr.id}>
              Preia prețurile din ofertă
            </Button>
          </div>
        ))}
      {open && (
        <>
          <div className="target-conditions panel-pad">
            <Field label="Categoria">
              <NativeSelect
                label="Categoria pentru care se calculează adaosul"
                value={segment}
                onChange={setSegment}
                options={Object.entries(segmentNames).map(([value, label]) => ({ value, label }))}
              />
            </Field>
            <Field label="Județul">
              <NativeSelect
                label="Județul prețului dorit"
                value={county}
                onChange={setCounty}
                options={state.counties.map((c) => ({ value: c.id, label: c.name }))}
              />
            </Field>
            <Field label="Transport">
              <NativeSelect
                label="Transportul prețului dorit"
                value={delivery}
                onChange={setDelivery}
                options={DELIVERY_OPTIONS}
              />
            </Field>
            <Field label="Cantitate de referință">
              <UnitNumberInput
                label="Cantitatea de referință"
                unit="buc"
                value={quantity}
                onChange={(v) => setQuantity(v ?? 1000)}
              />
            </Field>
            {presets.map((pr) => (
              <Button key={pr.id} size="sm" variant="outline" onClick={() => loadPreset(pr)}>
                Preia {pr.label}
              </Button>
            ))}
          </div>
          {missing?.length > 0 && (
            <p className="copy-warn panel-pad" data-target-missing>
              <TriangleAlertIcon size={16} />
              <span>
                Nu găsesc în {familyNames[family]} (activ{missing.some((r) => r.key) ? '' : ', același volum și gramaj'}):{' '}
                {missing
                  .map(
                    (r) =>
                      (r.name ||
                        formatNumber(r.volumeMl / 1000, r.volumeMl % 1000 ? 1 : 0) +
                          ' L · ' +
                          formatNumber(r.grams, 0) +
                          ' g') +
                      ' (' +
                      formatLei(r.price, 4) +
                      ')',
                  )
                  .join(', ')}
                {missing.some((r) => r.key)
                  ? '. Adaugă-le din Produse → Din cataloage sau completează prețul la produsul potrivit, în tabel.'
                  : '. Completează prețul la produsul potrivit, în tabel.'}
              </span>
            </p>
          )}
          <Table className="stable-table target-table">
            <TableHeader>
              <TableRow>
                <TableHead>Produs</TableHead>
                <TableHead className="num">Acum · fără TVA</TableHead>
                <TableHead>Preț dorit · fără TVA</TableHead>
                <TableHead className="num">Adaos propriu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ p, target, r, before }) => (
                <TableRow key={p.id} data-target-row={p.id}>
                  <TableCell>
                    <b>{productLabel(p)}</b>
                    <small className="cell-small">
                      {p.markup?.[segment] != null
                        ? 'Adaos propriu acum: ' + pct(p.markup[segment])
                        : 'Acum preia politica județului / familiei'}
                    </small>
                  </TableCell>
                  <TableCell className="num">
                    {before?.ok ? (
                      <>
                        <b>{formatLei(before.net, state.config.rounding ?? 2)}</b>
                        <small className="cell-small">adaos {pct(before.markup)}</small>
                      </>
                    ) : (
                      <small className="flex-warn">{before?.error || 'Indisponibil'}</small>
                    )}
                  </TableCell>
                  <TableCell>
                    <UnitNumberInput
                      label={'Preț dorit ' + productLabel(p)}
                      unit="lei"
                      placeholder="—"
                      value={target ?? null}
                      disabled={!before?.ok}
                      onChange={(v) =>
                        setTargets((t) => {
                          let n = { ...t };
                          return (v ? (n[p.id] = v) : delete n[p.id], n);
                        })
                      }
                    />
                  </TableCell>
                  <TableCell className="num">
                    {r?.ok ? (
                      <>
                        <b className={r.belowCost ? 'copy-diff' : ''}>{pct(r.rate)}</b>
                        <small className="cell-small">
                          {'→ ' + formatLei(r.net, state.config.rounding ?? 2)}
                          {r.segment !== segment ? ' · încadrat ' + segmentNames[r.segment] : ''}
                          {r.belowCost ? ' · sub cost' : r.exact ? '' : ' · cel mai apropiat preț'}
                        </small>
                      </>
                    ) : r ? (
                      <small className="flex-warn">{r.error}</small>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="target-actions panel-pad">
            <Button disabled={locked || !ready.length} onClick={apply} data-target-apply>
              <CheckIcon size={16} />
              Aplică adaosurile ({ready.length})
            </Button>
            <small>
              Adaosul se pune ca adaos propriu al produsului la {segmentNames[segment]}, calculat pentru{' '}
              {countyName}, {DELIVERY_OPTIONS.find((d) => d.value === delivery)?.label.toLowerCase()}. Are
              prioritate față de județ, familie și pragurile cantitative; în alte județe prețul diferă doar
              prin transport. Rămâne în ciornă până la „Salvează modificările”.
            </small>
          </div>
        </>
      )}
    </section>
  );
}

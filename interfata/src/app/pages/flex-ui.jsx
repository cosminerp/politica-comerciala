import * as React from 'react';
import './closures.css';
import { PlusIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { CheckboxField, Field, NativeSelect, UnitNumberInput } from '../components/ui/form-controls';
import { formatNumber } from '../lib/format';
import {
  FLEX_STRUCTURES,
  flexGeometry,
  flexGramsPerUm,
  flexMinimum,
  flexMinimumText,
  flexRecipe,
  flexRecipesFor,
  flexUnits,
} from '../engine/flex';
import { DrawingDialog, TechDrawing, flexDrawingData } from '../components/DrawingDialog';

// Configuratorul unui reper flexibil: aceleași câmpuri în Produse (administrator) și la ofertare (agent).
// Gramajul se calculează pe loc din geometrie și densitate; prețul vine din motorul de calcul.
// Gramajul și grosimea se pot introduce în ambele sensuri; desenul tehnic se actualizează pe loc.

/** Amestecul de materii prime: procente de masă, total 100%. */
export function MaterialsEditor({ materials, value, onChange, locked, label = 'Materie primă' }) {
  let list = value?.length ? value : [{ materialId: materials[0]?.id, pct: 1 }],
    total = list.reduce((s, m) => s + (m.pct || 0), 0),
    set = (i, patch) => onChange(list.map((m, k) => (k === i ? { ...m, ...patch } : m)));
  return (
    <div className="flex-materials">
      {list.map((m, i) => (
        <div key={i} className="flex-material-row">
          <NativeSelect
            label={label + ' ' + (i + 1)}
            disabled={locked}
            value={m.materialId}
            options={materials.map((x) => ({
              value: x.id,
              label: x.name + ' · ' + formatNumber(x.density, 3),
            }))}
            onChange={(v) => set(i, { materialId: v })}
          />
          {list.length > 1 && (
            <UnitNumberInput
              unit="%"
              percent
              label={'Procent ' + (i + 1)}
              disabled={locked}
              value={m.pct}
              onChange={(v) => set(i, { pct: v ?? 0 })}
            />
          )}
          {list.length > 1 && (
            <Button
              size="icon"
              variant="ghost"
              aria-label={'Elimină materialul ' + (i + 1)}
              disabled={locked}
              onClick={() => {
                let rest = list.filter((_, k) => k !== i);
                rest.length === 1 && (rest = [{ ...rest[0], pct: 1 }]);
                onChange(rest);
              }}
            >
              <Trash2Icon size={13} />
            </Button>
          )}
        </div>
      ))}
      <div className="flex-material-foot">
        <Button
          size="sm"
          variant="ghost"
          disabled={locked || list.length >= 6}
          onClick={() =>
            onChange([
              ...list.map((m) => (list.length === 1 ? { ...m, pct: 0.9 } : m)),
              {
                materialId:
                  materials.find((x) => !list.some((m) => m.materialId === x.id))?.id ?? materials[0].id,
                pct: list.length === 1 ? 0.1 : 0,
              },
            ])
          }
        >
          <PlusIcon size={13} />
          Amestec
        </Button>
        {list.length > 1 && (
          <small className={Math.abs(total - 1) > 1e-6 ? 'flex-warn' : 'muted'}>
            {'Total '}
            {formatNumber(total * 100, 1)}%
          </small>
        )}
      </div>
    </div>
  );
}

var mm = 'mm';

var round3 = (v) => Math.round(v * 1e3) / 1e3;

/**
 * Grosimea și gramajul, legate în ambele sensuri: grosimea introdusă → gramajul calculat; gramajul introdus →
 * grosimea calculată (cât rezultă), păstrată la orice altă modificare a dimensiunilor sau a materialului.
 * Agentul decide la final: păstrează gramajul lui (cu grosimea calculată) sau rotunjește grosimea.
 */
function ThicknessGrams({ fs, fam, cfg, onChange, locked }) {
  let perUm = flexGramsPerUm(fs, fam, cfg),
    extra = cfg.extraGrams || 0,
    [lock, setLock] = React.useState(null),
    t = cfg.thicknessUm,
    computed = perUm && t > 0 ? round3(perUm * t + extra) : null,
    whole = t > 0 ? Math.max(1, Math.round(t)) : null;
  React.useEffect(() => {
    // Gramajul fixat de agent: la orice altă modificare, grosimea se recalculează.
    if (!lock || !perUm || !(lock.grams > extra)) return;
    let next = round3((lock.grams - extra) / perUm);
    next > 0 && Math.abs(next - (t ?? 0)) > 1e-9 && onChange({ thicknessUm: next });
  }, [perUm, extra, lock?.grams]);
  return (
    <>
      <Field label="Grosime (un strat)">
        <UnitNumberInput
          unit="µm"
          label="Grosime (un strat)"
          disabled={locked}
          value={t ?? null}
          onChange={(v) => (setLock(null), onChange({ thicknessUm: v }))}
        />
      </Field>
      <Field label="Gramaj">
        <UnitNumberInput
          unit="g / buc"
          label="Gramaj"
          disabled={locked || !perUm}
          value={lock ? lock.grams : computed}
          placeholder={perUm ? 'calculat' : 'după dimensiuni'}
          onChange={(v) => setLock(v > 0 ? { grams: v } : null)}
        />
      </Field>
      <div className={'flex-grams-note' + (lock ? ' locked' : '')}>
        {!perUm ? (
          <small className="muted">
            Gramajul se calculează după ce completezi dimensiunile și materialul.
          </small>
        ) : lock ? (
          lock.grams > extra ? (
            <>
              <small>
                Gramaj introdus: <b>{formatNumber(lock.grams, 3)} g</b> → grosime calculată{' '}
                <b>{formatNumber(t ?? 0, 3)} µm</b>.
              </small>
              {whole && Math.abs(t - whole) > 5e-4 && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={locked}
                  onClick={() => (setLock(null), onChange({ thicknessUm: whole }))}
                >
                  Rotunjește la {whole} µm ({formatNumber(perUm * whole + extra, 3)} g)
                </Button>
              )}
            </>
          ) : (
            <small className="flex-warn">
              Gramajul trebuie să fie mai mare decât adaosul de material ({formatNumber(extra, 3)} g).
            </small>
          )
        ) : (
          <small className="muted">
            Gramajul rezultă din grosime. Poți introduce gramajul dorit: grosimea se recalculează.
          </small>
        )}
      </div>
    </>
  );
}

/** Desenul tehnic live al reperului, cu mărire (specificațiile complete în fereastra mărită). */
export function FlexDrawing({ fs, fam, cfg, title }) {
  let [open, setOpen] = React.useState(null),
    { svg } = React.useMemo(() => flexDrawingData(fs, fam, cfg), [fs, fam, cfg]);
  return (
    <div className="flex-drawing">
      {svg ? (
        <button
          type="button"
          className="flex-drawing-view"
          title="Mărește desenul tehnic"
          aria-label="Mărește desenul tehnic"
          onClick={() => setOpen({ fs, fam, cfg, title })}
        >
          <TechDrawing svg={svg} />
        </button>
      ) : (
        <p className="muted flex-drawing-empty">Desenul tehnic apare după ce completezi lățimea.</p>
      )}
      <DrawingDialog target={open} onClose={() => setOpen(null)} />
    </div>
  );
}

/**
 * 2.22.0 · Cum se vinde reperul: cu dimensiuni (grosime, lățime, gramaj) sau la kilogram, fără dimensiuni (doar rețeta,
 * imprimarea și traseul de utilaje; opțional greutatea rolei, pentru prețul pe rolă).
 */
export function FlexModeToggle({ cfg, onChange, locked }) {
  let perKg = !!cfg.perKg;
  return (
    <div className="flex-mode" role="group" aria-label="Cum se vinde reperul">
      <button
        type="button"
        aria-pressed={!perKg}
        disabled={locked}
        onClick={() => perKg && onChange({ perKg: false })}
      >
        <b>Reper cu dimensiuni</b>
        <small>lățime, grosime, gramaj</small>
      </button>
      <button
        type="button"
        aria-pressed={perKg}
        disabled={locked}
        onClick={() => perKg || onChange({ perKg: true, priceFromId: null })}
      >
        <b>La kilogram</b>
        <small>fără dimensiuni: rețetă și utilaje</small>
      </button>
    </div>
  );
}

/** Câmpurile configurației, după geometria familiei. `onChange(patch)` primește doar ce s-a modificat. */
export function FlexConfigFields({
  fs,
  fam,
  cfg,
  onChange,
  locked,
  withPrint = true,
  drawing = true,
  title,
  kgMode = false,
  priceBase = null,
}) {
  let perKg = !!cfg.perKg,
    g = fam.geometry,
    num = (key, label, unit, placeholder, extra = {}) => (
      <Field label={label}>
        <UnitNumberInput
          unit={unit}
          label={label}
          disabled={locked}
          value={cfg[key] ?? null}
          placeholder={placeholder}
          onChange={(v) => onChange({ [key]: v })}
          {...extra}
        />
      </Field>
    ),
    units = fam.units || ['kg'],
    current = flexRecipe(fs, cfg.recipeId),
    recipes = [
      ...flexRecipesFor(fs, fam.id),
      ...(current && !flexRecipesFor(fs, fam.id).includes(current) ? [current] : []),
    ];
  return (
    <div className={'flex-config' + (drawing && !perKg ? ' with-drawing' : '')}>
      <div className="flex-config-grid">
        {kgMode && <FlexModeToggle cfg={cfg} onChange={onChange} locked={locked} />}
        {perKg ? (
          <>
            {num('rollKg', 'Greutate rolă (opțional)', 'kg / rolă', 'doar la kg')}
            <p className="flex-kg-note">
              Fără grosime și lățime: prețul se calculează pe kilogram (rețeta, utilajele și regulile
              familiei). Cu greutatea rolei, se poate oferta și pe rolă. Reperele cu dimensiuni își pot lua
              prețul pe kg de aici.
            </p>
          </>
        ) : g === 'film' ? (
          <>
            <Field label="Structură">
              <NativeSelect
                label="Structura foliei"
                disabled={locked}
                value={cfg.structure || 'flat'}
                options={FLEX_STRUCTURES}
                onChange={(v) => onChange({ structure: v })}
              />
            </Field>
            {num('widthMm', 'Lățime W', mm)}
            {cfg.structure === 'tube' && num('sideGussetMm', 'Pliu P (pe o parte)', mm, '0')}
          </>
        ) : (
          <>
            {num('widthMm', 'Lățime W (pliat)', mm)}
            {num('sideGussetMm', 'Pliu lateral P (pe o parte)', mm, '0')}
            {num('lengthMm', 'Lungime L', mm)}
            {g === 'bag' && num('bottomGussetMm', 'Pliu de fund (pe o parte)', mm, '0')}
            {g === 'bag' && num('flapMm', 'Clapă (un strat)', mm, '0')}
            {num('cutWidthMm', g === 'tshirt' ? 'Decupaj gură · lățime' : 'Decupaj mâner · lățime', mm, '0')}
            {num(
              'cutDepthMm',
              g === 'tshirt' ? 'Decupaj gură · adâncime' : 'Decupaj mâner · adâncime',
              mm,
              '0',
            )}
            {(cfg.cutWidthMm > 0 || g === 'tshirt') &&
              num('cutShapePct', 'Formă decupaj (din dreptunghi)', '%', '100', { percent: true })}
            {g === 'bag' && num('extraGrams', 'Adaos material (șnur, întăritură)', 'g / buc', '0')}
          </>
        )}
        {perKg ? null : g === 'film' ? (
          num('thicknessUm', 'Grosime (un strat)', 'µm')
        ) : (
          <ThicknessGrams key={fam.id} fs={fs} fam={fam} cfg={cfg} onChange={onChange} locked={locked} />
        )}
        {!perKg &&
          units.includes('set') &&
          g !== 'film' &&
          num('piecesPerSet', 'Bucăți într-un set', 'buc / set')}
        {!perKg &&
          units.includes('rolă') &&
          g !== 'film' &&
          num('piecesPerRoll', 'Bucăți pe rolă', 'buc / rolă')}
        {!perKg && g === 'film' && units.includes('rolă') && num('rollLengthM', 'Lungime rolă', 'm')}
        {!perKg && g === 'film' && units.includes('rolă') && num('rollKg', 'sau greutate rolă', 'kg')}
      </div>
      <div className="flex-config-side">
        {drawing && !perKg && <FlexDrawing fs={fs} fam={fam} cfg={cfg} title={title} />}
        <Field label="Materie primă">
          {priceBase && (
            <small className="flex-kg-note" data-price-base={priceBase.id}>
              Amestecul produsului la kilogram „{priceBase.name}”: prețul pe kg vine de acolo.
            </small>
          )}
          {!priceBase && recipes.length > 0 && (
            <NativeSelect
              label="Rețeta"
              disabled={locked}
              value={cfg.recipeId || ''}
              options={[
                { value: '', label: 'Amestec propriu (fără rețetă)' },
                ...recipes.map((r) => ({ value: r.id, label: 'Rețeta: ' + r.name })),
              ]}
              onChange={(v) => {
                let r = recipes.find((x) => x.id === v);
                onChange(
                  r ? { recipeId: r.id, materials: structuredClone(r.materials) } : { recipeId: null },
                );
              }}
            />
          )}
          <MaterialsEditor
            materials={fs.materials}
            value={cfg.materials}
            locked={locked || !!cfg.recipeId || !!priceBase}
            onChange={(v) => onChange({ materials: v, recipeId: null })}
          />
          {cfg.recipeId && !priceBase && (
            <small className="muted">Amestecul vine din rețetă (se modifică în Rețete).</small>
          )}
        </Field>
        {withPrint && fam.printable !== false && (
          <div className="flex-print">
            <CheckboxField
              disabled={locked}
              checked={!!cfg.printed}
              onChange={(v) => onChange({ printed: v, colors: v ? (cfg.colors ?? 1) : null })}
            >
              Imprimat (personalizat)
            </CheckboxField>
            {cfg.printed && (
              <UnitNumberInput
                unit="culori"
                label="Număr de culori"
                disabled={locked}
                value={cfg.colors ?? 1}
                onChange={(v) => onChange({ colors: v ?? 1 })}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Rezultatul geometriei: gramaj, set, rolă, minim. Erorile se arată pe înțeles, fără a bloca editarea. */
export function FlexWeights({ fs, fam, cfg, product }) {
  let geo = null,
    error = '';
  try {
    geo = flexGeometry(fs, fam, cfg);
  } catch (e) {
    error = e.message;
  }
  if (!geo) return <p className="flex-weights flex-warn">{error}</p>;
  let min = flexMinimum(fam, product || { flex: cfg }),
    items = [];
  geo.pieces && items.push(['Gramaj', formatNumber(geo.netGrams, 3) + ' g / buc']);
  geo.cutGrams > 0 && items.push(['Decupat', formatNumber(geo.cutGrams, 3) + ' g / buc']);
  geo.setGrams &&
    items.push([
      'Set',
      formatNumber(geo.setGrams, 2) + ' g · ' + formatNumber(geo.setGrams / 1e3, 4) + ' kg',
    ]);
  geo.gramsPerMeter && items.push(['Folie', formatNumber(geo.gramsPerMeter, 2) + ' g / m']);
  geo.rollKg && items.push(['Rolă', formatNumber(geo.rollKg, 3) + ' kg']);
  geo.pieces && items.push(['La 1 kg', formatNumber(1e3 / geo.netGrams, 0) + ' buc']);
  geo.perKg && items.unshift(['Se vinde', geo.rollKg ? 'la kg și la rolă' : 'la kg']);
  items.push(['Densitate amestec', formatNumber(geo.density, 3) + ' g/cm³']);
  return (
    <div className="flex-weights">
      {items.map(([k, v]) => (
        <span key={k}>
          <small>{k}</small>
          <b>{v}</b>
        </span>
      ))}
      <p>{min ? flexMinimumText(geo, min) : 'Produs de stoc: fără minim de fabricație.'}</p>
      <p className="muted">Unități de ofertare: {flexUnits(fam, geo).join(', ')}.</p>
    </div>
  );
}
